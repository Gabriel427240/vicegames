"use server";

import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { withDb } from "@/db";
import { getUser } from "@/features/auth/session";
import { cartItemsSchema, type Quote } from "@/features/cart/types";
import { notifyOrderPaid } from "@/features/orders/notify";
import { cancelOrder, createOrder, fulfillOrder, recordPayment } from "@/features/orders/service";
import { decryptKeySql } from "@/lib/crypto/keys";
import { canSimulate, getGateway, paymentsEnabled } from "@/lib/payments";
import { cpfDigits, isValidCpf } from "@/lib/utils/cpf";

const placeOrderSchema = z.object({
  items: cartItemsSchema.min(1),
  method: z.enum(["pix", "card"]),
  fullName: z
    .string()
    .trim()
    .min(5)
    .max(120)
    .refine((v) => v.split(/\s+/).length >= 2),
  cpf: z.string().refine(isValidCpf),
  acceptedTerms: z.literal(true),
  couponCode: z.string().max(60).nullish(),
});

export type PlaceOrderResult =
  | { ok: true; orderId: string }
  | {
      ok: false;
      error:
        | "login"
        | "dados"
        | "cpf-em-uso"
        | "carrinho"
        | "cupom"
        | "estoque"
        | "indisponivel"
        | "cartao-em-breve"
        | "pagamento";
      quote?: Quote | null;
    };

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const user = await getUser();
  if (!user?.email) return { ok: false, error: "login" };
  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "dados" };
  const { items, method, fullName, couponCode } = parsed.data;
  const cpf = cpfDigits(parsed.data.cpf);

  if (!paymentsEnabled()) return { ok: false, error: "indisponivel" };
  // Cartão real depende do formulário seguro do Mercado Pago (Card Payment Brick).
  if (method === "card" && !canSimulate()) return { ok: false, error: "cartao-em-breve" };

  // Nome e CPF ficam no perfil (o Pix exige CPF do pagador).
  try {
    await withDb((db) =>
      db.execute(sql`update profiles set full_name = ${fullName}, cpf = ${cpf}, updated_at = now() where id = ${user.id}`),
    );
  } catch (err) {
    if (String(err).includes("profiles_cpf_key")) return { ok: false, error: "cpf-em-uso" };
    throw err;
  }

  const order = await createOrder({ userId: user.id, items, method, couponCode });
  if (!order) return { ok: false, error: "indisponivel" };
  if (!order.ok) return { ok: false, error: order.reason, quote: "quote" in order ? order.quote : undefined };

  try {
    const gateway = getGateway();
    const [firstName, ...rest] = fullName.split(/\s+/);
    const charge = await gateway.createPix({
      orderId: order.orderId,
      amountCents: order.totalCents,
      description: `Vice Games - pedido ${order.orderId.slice(0, 8).toUpperCase()}`,
      payer: { email: user.email, firstName: firstName!, lastName: rest.join(" "), cpf },
      expiresAt: order.expiresAt,
    });
    await withDb((db) =>
      recordPayment(db, {
        orderId: order.orderId,
        gateway: charge.gateway,
        gatewayPaymentId: charge.gatewayPaymentId,
        status: charge.status,
        amountCents: charge.amountCents,
        payload: {
          qrCode: charge.qrCode,
          qrCodeBase64: charge.qrCodeBase64,
          expiresAt: charge.expiresAt,
          gateway: charge.raw,
        },
      }),
    );
  } catch (err) {
    console.error("[checkout] criar cobrança:", err);
    await cancelOrder(order.orderId);
    return { ok: false, error: "pagamento" };
  }

  return { ok: true, orderId: order.orderId };
}

async function ownOrder(orderId: string, userId: string) {
  if (!z.uuid().safeParse(orderId).success) return null;
  const rows = await withDb((db) =>
    db.execute(sql`select id, status, total_cents from orders where id = ${orderId} and user_id = ${userId}`),
  );
  return (rows as unknown as { id: string; status: string; total_cents: number }[] | null)?.[0] ?? null;
}

/** SÓ DESENVOLVIMENTO LOCAL: aprova o pagamento simulado e entrega como o webhook faria. */
export async function simulateApproval(orderId: string): Promise<{ ok: boolean }> {
  if (!canSimulate()) return { ok: false };
  const user = await getUser();
  if (!user) return { ok: false };
  const order = await ownOrder(orderId, user.id);
  if (!order || order.status !== "pending") return { ok: false };
  await withDb((db) =>
    db.execute(sql`update payments set status = 'approved', updated_at = now() where order_id = ${orderId} and gateway = 'simulado'`),
  );
  const result = await fulfillOrder(orderId, Number(order.total_cents));
  await notifyOrderPaid(orderId, result);
  return { ok: true };
}

/** Revela as chaves entregues do pedido ao dono, registrando em audit_logs. */
export async function revealKeys(orderId: string): Promise<{ itemId: string; code: string }[] | null> {
  const user = await getUser();
  if (!user) return null;
  const order = await ownOrder(orderId, user.id);
  if (!order || (order.status !== "paid" && order.status !== "delivered")) return null;

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim().slice(0, 45) || null;
  return withDb(async (db) => {
    const rows = (await db.execute(sql`
      select oi.id as item_id, ${decryptKeySql(sql`k.code_encrypted`)} as code
      from order_items oi join key_inventory k on k.id = oi.key_id
      where oi.order_id = ${orderId} and oi.delivered_at is not null
      order by oi.id`)) as unknown as { item_id: string; code: string }[];
    await db.execute(sql`
      insert into audit_logs (actor_id, action, entity, entity_id, data, ip)
      values (${user.id}, 'key.reveal', 'order', ${orderId}, ${JSON.stringify({ items: rows.length })}::jsonb, ${ip})`);
    return rows.map((r) => ({ itemId: r.item_id, code: r.code }));
  });
}
