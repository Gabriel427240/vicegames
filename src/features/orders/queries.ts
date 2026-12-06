import "server-only";
import { sql } from "drizzle-orm";
import { withDb } from "@/db";
import type { PlatformFamily } from "@/features/catalog/types";

export type OrderStatus = "pending" | "paid" | "delivered" | "cancelled" | "refunded";

export type OrderItemView = {
  id: string;
  title: string;
  gameSlug: string;
  coverUrl: string | null;
  platformName: string;
  platformFamily: PlatformFamily;
  preorder: boolean;
  releaseDate: string | null;
  unitPriceCents: number;
  delivered: boolean;
};

export type OrderView = {
  id: string;
  status: OrderStatus;
  method: "pix" | "card";
  subtotalCents: number;
  discountCents: number;
  /** Código do cupom usado, se houver. */
  couponCode: string | null;
  totalCents: number;
  createdAt: string;
  paidAt: string | null;
  items: OrderItemView[];
  payment: {
    gateway: string;
    status: string;
    qrCode: string | null;
    qrCodeBase64: string | null;
    expiresAt: string | null;
  } | null;
};

/** Pedido do usuário (null se não existir ou for de outra pessoa). */
export async function getOrder(orderId: string, userId: string): Promise<OrderView | null> {
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return null;
  return withDb(async (db) => {
    const [o] = (await db.execute(sql`
      select id, status, payment_method, subtotal_cents, discount_cents, total_cents,
             to_json(created_at) #>> '{}' as created_at, to_json(paid_at) #>> '{}' as paid_at,
             (select c.code from coupons c where c.id = orders.coupon_id) as coupon_code
      from orders where id = ${orderId} and user_id = ${userId}`)) as unknown as {
      id: string;
      status: OrderStatus;
      payment_method: "pix" | "card";
      subtotal_cents: number;
      discount_cents: number;
      total_cents: number;
      created_at: string;
      paid_at: string | null;
      coupon_code: string | null;
    }[];
    if (!o) return null;

    const items = (await db.execute(sql`
      select oi.id, g.title, g.slug, g.cover_url, pl.name as pl_name, pl.family as pl_family,
             p.preorder, g.release_date::text as release_date, oi.unit_price_cents,
             oi.delivered_at is not null as delivered
      from order_items oi
      join products p on p.id = oi.product_id
      join games g on g.id = p.game_id
      join platforms pl on pl.id = p.platform_id
      where oi.order_id = ${orderId}
      order by g.title, oi.id`)) as unknown as {
      id: string;
      title: string;
      slug: string;
      cover_url: string | null;
      pl_name: string;
      pl_family: PlatformFamily;
      preorder: boolean;
      release_date: string | null;
      unit_price_cents: number;
      delivered: boolean;
    }[];

    const [pay] = (await db.execute(sql`
      select gateway, status, payload->>'qrCode' as qr_code, payload->>'qrCodeBase64' as qr_b64,
             payload->>'expiresAt' as expires_at
      from payments where order_id = ${orderId} order by received_at desc limit 1`)) as unknown as {
      gateway: string;
      status: string;
      qr_code: string | null;
      qr_b64: string | null;
      expires_at: string | null;
    }[];

    return {
      id: o.id,
      status: o.status,
      method: o.payment_method,
      subtotalCents: Number(o.subtotal_cents),
      discountCents: Number(o.discount_cents),
      couponCode: o.coupon_code,
      totalCents: Number(o.total_cents),
      createdAt: o.created_at,
      paidAt: o.paid_at,
      items: items.map((i) => ({
        id: i.id,
        title: i.title,
        gameSlug: i.slug,
        coverUrl: i.cover_url,
        platformName: i.pl_name,
        platformFamily: i.pl_family,
        preorder: i.preorder,
        releaseDate: i.release_date,
        unitPriceCents: Number(i.unit_price_cents),
        delivered: i.delivered,
      })),
      payment: pay
        ? {
            gateway: pay.gateway,
            status: pay.status,
            qrCode: pay.qr_code,
            qrCodeBase64: pay.qr_b64,
            expiresAt: pay.expires_at,
          }
        : null,
    };
  });
}

export type OrderSummary = {
  id: string;
  status: OrderStatus;
  totalCents: number;
  createdAt: string;
  items: number;
  firstTitle: string;
};

/** Pedidos do usuário, mais recentes primeiro. */
export async function listOrders(userId: string): Promise<OrderSummary[]> {
  const rows = await withDb((db) =>
    db.execute(sql`
      select o.id, o.status, o.total_cents, to_json(o.created_at) #>> '{}' as created_at,
             count(oi.id)::int as items, min(g.title) as first_title
      from orders o
      join order_items oi on oi.order_id = o.id
      join products p on p.id = oi.product_id
      join games g on g.id = p.game_id
      where o.user_id = ${userId}
      group by o.id
      order by o.created_at desc
      limit 50`),
  );
  return ((rows ?? []) as unknown as {
    id: string;
    status: OrderStatus;
    total_cents: number;
    created_at: string;
    items: number;
    first_title: string;
  }[]).map((r) => ({
    id: r.id,
    status: r.status,
    totalCents: Number(r.total_cents),
    createdAt: r.created_at,
    items: r.items,
    firstTitle: r.first_title,
  }));
}
