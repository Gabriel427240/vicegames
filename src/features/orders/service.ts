import "server-only";
import { sql } from "drizzle-orm";
import { withDb } from "@/db";
import { publicQuote, quoteCart } from "@/features/cart/quote";
import type { CartItem, Quote } from "@/features/cart/types";
import type { GatewayStatus } from "@/lib/payments/types";

type Db = Parameters<Parameters<typeof withDb>[0]>[0];
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/** Tempo para pagar: a reserva das chaves e o Pix vencem juntos. */
export const RESERVATION_MINUTES = 30;

export type CreateOrderResult =
  | { ok: true; orderId: string; totalCents: number; expiresAt: Date }
  | { ok: false; reason: "carrinho" | "cupom"; quote: Quote | null }
  | { ok: false; reason: "estoque" };

/**
 * Cancela pedidos pendentes vencidos e devolve as chaves ao estoque (e o uso do cupom).
 * Roda antes de reservar, para a reserva enxergar o estoque real.
 */
export async function releaseExpired(tx: Tx | Db) {
  await tx.execute(sql`
    with expired as (
      update orders set status = 'cancelled', updated_at = now()
      where status = 'pending' and created_at < now() - make_interval(mins => ${RESERVATION_MINUTES})
      returning id, coupon_id
    ),
    coupon_back as (
      update coupons c set used_count = greatest(c.used_count - n.qty, 0)
      from (select coupon_id, count(*)::int as qty from expired where coupon_id is not null group by coupon_id) n
      where c.id = n.coupon_id
      returning c.id
    ),
    freed as (
      update order_items oi set key_id = null
      where oi.order_id in (select id from expired) and oi.key_id is not null
      returning oi.key_id as old_key
    )
    update key_inventory k set status = 'available', reserved_until = null
    from freed where k.id = freed.old_key and k.status = 'reserved'`);
}

/**
 * Cria o pedido pendente com preços do servidor e reserva uma chave por unidade.
 * Tudo numa transação: ou o pedido sai completo, ou nada muda.
 */
export async function createOrder(input: {
  userId: string;
  items: CartItem[];
  method: "pix" | "card";
  couponCode?: string | null;
}): Promise<CreateOrderResult | null> {
  return withDb((db) =>
    db.transaction(async (tx) => {
      await releaseExpired(tx);
      const quote = await quoteCart(input.items, { db: tx as unknown as Db, couponCode: input.couponCode });
      if (!quote || quote.blocked) {
        return { ok: false as const, reason: "carrinho" as const, quote: quote && publicQuote(quote) };
      }
      if (quote.couponError) return { ok: false as const, reason: "cupom" as const, quote: publicQuote(quote) };

      if (quote.couponId) {
        // Conta o uso já na criação (pedidos simultâneos não estouram o limite); devolvido se cancelar.
        const [ok] = (await tx.execute(sql`
          update coupons set used_count = used_count + 1
          where id = ${quote.couponId} and active and (usage_limit is null or used_count < usage_limit)
          returning id`)) as unknown as { id: string }[];
        if (!ok) {
          return {
            ok: false as const,
            reason: "cupom" as const,
            quote: { ...publicQuote(quote), coupon: null, couponError: "Este cupom esgotou." },
          };
        }
      }

      const subtotal = quote.subtotalCents;
      const total = input.method === "pix" ? quote.pixTotalCents : quote.totalCents;
      const expiresAt = new Date(Date.now() + RESERVATION_MINUTES * 60_000);

      const [order] = (await tx.execute(sql`
        insert into orders (user_id, status, subtotal_cents, discount_cents, total_cents, payment_method, coupon_id)
        values (${input.userId}, 'pending', ${subtotal}, ${subtotal - total}, ${total}, ${input.method}, ${quote.couponId})
        returning id`)) as unknown as { id: string }[];
      const orderId = order!.id;

      for (const line of quote.lines) {
        let keyIds: string[] = [];
        if (!line.preorder) {
          // Trava as chaves escolhidas; pedidos simultâneos pegam outras (skip locked).
          const keys = (await tx.execute(sql`
            select id from key_inventory
            where product_id = ${line.productId} and status = 'available'
            order by created_at
            limit ${line.quantity}
            for update skip locked`)) as unknown as { id: string }[];
          if (keys.length < line.quantity) throw new OutOfStock();
          keyIds = keys.map((k) => k.id);
          await tx.execute(sql`
            update key_inventory set status = 'reserved', reserved_until = ${expiresAt.toISOString()}
            where id in (${sql.join(keyIds.map((id) => sql`${id}::uuid`), sql`, `)})`);
        }
        for (let i = 0; i < line.quantity; i++) {
          await tx.execute(sql`
            insert into order_items (order_id, product_id, unit_price_cents, key_id)
            values (${orderId}, ${line.productId}, ${line.unitPriceCents}, ${keyIds[i] ?? null})`);
        }
      }
      return { ok: true as const, orderId, totalCents: total, expiresAt };
    }),
  ).catch((err) => {
    if (err instanceof OutOfStock) return { ok: false as const, reason: "estoque" as const };
    throw err;
  });
}

class OutOfStock extends Error {}

/** Grava (ou atualiza) o evento do gateway. Idempotente por (gateway, id). */
export async function recordPayment(
  tx: Tx | Db,
  p: { orderId: string; gateway: string; gatewayPaymentId: string; status: GatewayStatus; amountCents: number; payload: unknown },
) {
  await tx.execute(sql`
    insert into payments (order_id, gateway, gateway_payment_id, status, amount_cents, payload)
    values (${p.orderId}, ${p.gateway}, ${p.gatewayPaymentId}, ${p.status}, ${p.amountCents}, ${JSON.stringify(p.payload)}::jsonb)
    on conflict (gateway, gateway_payment_id) do update
      set status = excluded.status, amount_cents = excluded.amount_cents,
          payload = excluded.payload, updated_at = now()`);
}

export type FulfillResult =
  | "entregue"
  | "pago-aguardando-lancamento"
  | "ja-processado"
  | "valor-divergente"
  | "sem-estoque"
  | "pedido-inexistente";

/**
 * Pagamento aprovado: marca o pedido como pago e entrega as chaves reservadas.
 * Idempotente (pode ser chamado várias vezes para o mesmo pedido).
 * Se a reserva tinha vencido e as chaves foram liberadas, tenta pegar outras.
 */
export async function fulfillOrder(orderId: string, paidCents: number): Promise<FulfillResult> {
  const result = await withDb((db) =>
    db.transaction(async (tx): Promise<FulfillResult> => {
      const [order] = (await tx.execute(sql`
        select id, status, total_cents from orders where id = ${orderId} for update`)) as unknown as {
        id: string;
        status: string;
        total_cents: number;
      }[];
      if (!order) return "pedido-inexistente";
      if (order.status === "paid" || order.status === "delivered" || order.status === "refunded") {
        return "ja-processado";
      }
      if (paidCents !== Number(order.total_cents)) return "valor-divergente";

      // Itens sem chave e que não são pré-venda (reserva vencida): pega chaves livres agora.
      const missing = (await tx.execute(sql`
        select oi.id, oi.product_id from order_items oi
        join products p on p.id = oi.product_id
        where oi.order_id = ${orderId} and oi.key_id is null and not p.preorder`)) as unknown as {
        id: string;
        product_id: string;
      }[];
      for (const item of missing) {
        const [key] = (await tx.execute(sql`
          select id from key_inventory
          where product_id = ${item.product_id}
            and (status = 'available' or (status = 'reserved' and reserved_until < now()))
            and not exists (select 1 from order_items x where x.key_id = key_inventory.id)
          order by created_at limit 1 for update skip locked`)) as unknown as { id: string }[];
        if (!key) {
          await tx.execute(sql`update orders set status = 'paid', paid_at = now() where id = ${orderId}`);
          return "sem-estoque";
        }
        await tx.execute(sql`update order_items set key_id = ${key.id} where id = ${item.id}`);
      }

      await tx.execute(sql`
        update key_inventory k set status = 'sold', sold_at = now(), reserved_until = null
        from order_items oi where oi.order_id = ${orderId} and oi.key_id = k.id`);
      await tx.execute(sql`
        update order_items set delivered_at = now()
        where order_id = ${orderId} and key_id is not null and delivered_at is null`);
      const [{ pending }] = (await tx.execute(sql`
        select count(*)::int as pending from order_items
        where order_id = ${orderId} and delivered_at is null`)) as unknown as { pending: number }[];
      const status = pending === 0 ? "delivered" : "paid";
      await tx.execute(sql`
        update orders set status = ${status}, paid_at = coalesce(paid_at, now()), updated_at = now()
        where id = ${orderId}`);
      return status === "delivered" ? "entregue" : "pago-aguardando-lancamento";
    }),
  );
  return result ?? "pedido-inexistente";
}

/** Pagamento recusado, cancelado ou estornado antes da entrega: libera as chaves. */
export async function cancelOrder(orderId: string) {
  await withDb((db) =>
    db.transaction(async (tx) => {
      const [order] = (await tx.execute(sql`
        update orders set status = 'cancelled', updated_at = now()
        where id = ${orderId} and status = 'pending' returning id, coupon_id`)) as unknown as {
        id: string;
        coupon_id: string | null;
      }[];
      if (!order) return;
      if (order.coupon_id) {
        await tx.execute(sql`update coupons set used_count = greatest(used_count - 1, 0) where id = ${order.coupon_id}`);
      }
      await tx.execute(sql`
        update key_inventory k set status = 'available', reserved_until = null
        from order_items oi where oi.order_id = ${orderId} and oi.key_id = k.id and k.status = 'reserved'`);
      await tx.execute(sql`update order_items set key_id = null where order_id = ${orderId}`);
    }),
  );
}

/**
 * Entrega itens de pedidos JÁ PAGOS que ficaram sem chave (pré-venda ou falta de estoque),
 * do mais antigo para o mais novo. Chamado ao importar chaves e pelo botão do admin.
 * Devolve os pedidos que mudaram (para avisar por e-mail).
 */
export async function deliverWaiting(filter: { productId?: string; orderId?: string } = {}): Promise<
  { orderId: string; result: FulfillResult }[]
> {
  const changed = await withDb((db) =>
    db.transaction(async (tx) => {
      const waiting = (await tx.execute(sql`
        select oi.id, oi.order_id, oi.product_id
        from order_items oi
        join orders o on o.id = oi.order_id
        where o.status = 'paid' and oi.key_id is null
          ${filter.productId ? sql`and oi.product_id = ${filter.productId}` : sql``}
          ${filter.orderId ? sql`and oi.order_id = ${filter.orderId}` : sql``}
        order by o.paid_at, oi.id
        for update of oi skip locked`)) as unknown as { id: string; order_id: string; product_id: string }[];

      const touched = new Set<string>();
      for (const item of waiting) {
        const [key] = (await tx.execute(sql`
          select id from key_inventory
          where product_id = ${item.product_id} and status = 'available'
            and not exists (select 1 from order_items x where x.key_id = key_inventory.id)
          order by created_at limit 1 for update skip locked`)) as unknown as { id: string }[];
        if (!key) continue;
        await tx.execute(sql`update key_inventory set status = 'sold', sold_at = now(), reserved_until = null where id = ${key.id}`);
        await tx.execute(sql`update order_items set key_id = ${key.id}, delivered_at = now() where id = ${item.id}`);
        touched.add(item.order_id);
      }

      const out: { orderId: string; result: FulfillResult }[] = [];
      for (const orderId of touched) {
        const [{ pending }] = (await tx.execute(sql`
          select count(*)::int as pending from order_items where order_id = ${orderId} and delivered_at is null`)) as unknown as {
          pending: number;
        }[];
        if (pending === 0) {
          await tx.execute(sql`update orders set status = 'delivered', updated_at = now() where id = ${orderId}`);
        }
        out.push({ orderId, result: pending === 0 ? "entregue" : "pago-aguardando-lancamento" });
      }
      return out;
    }),
  );
  return changed ?? [];
}
