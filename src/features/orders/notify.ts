import "server-only";
import { sql } from "drizzle-orm";
import { withDb } from "@/db";
import { sendEmail } from "@/lib/email/send";
import { orderPaidEmail } from "@/lib/email/templates";
import type { FulfillResult } from "./service";

/**
 * Avisa o cliente por e-mail quando o pagamento acabou de ser aprovado.
 * Só para resultados que mudaram o pedido agora (não reenvia em "ja-processado").
 * Nunca lança erro: falha de e-mail não pode desfazer uma entrega.
 */
export async function notifyOrderPaid(
  orderId: string,
  result: FulfillResult,
  /** Diferencia o aviso de pagamento do aviso de chave entregue depois (pré-venda, reposição). */
  tag: "pago" | "chave" = "pago",
): Promise<void> {
  if (result !== "entregue" && result !== "pago-aguardando-lancamento") return;
  try {
    const data = await withDb(async (db) => {
      const [o] = (await db.execute(sql`
        select o.id, o.total_cents, o.payment_method, u.email, pr.full_name
        from orders o
        join auth.users u on u.id = o.user_id
        left join profiles pr on pr.id = o.user_id
        where o.id = ${orderId}`)) as unknown as {
        id: string;
        total_cents: number;
        payment_method: "pix" | "card";
        email: string | null;
        full_name: string | null;
      }[];
      if (!o?.email) return null;
      const items = (await db.execute(sql`
        select g.title, pl.name as platform, p.preorder, oi.delivered_at is not null as delivered
        from order_items oi
        join products p on p.id = oi.product_id
        join games g on g.id = p.game_id
        join platforms pl on pl.id = p.platform_id
        where oi.order_id = ${orderId}
        order by g.title`)) as unknown as {
        title: string;
        platform: string;
        preorder: boolean;
        delivered: boolean;
      }[];
      return { o, items };
    });
    if (!data) return;

    const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.vicegamestc.com";
    const email = orderPaidEmail({
      orderId,
      customerName: data.o.full_name,
      totalCents: Number(data.o.total_cents),
      method: data.o.payment_method,
      items: data.items,
      orderUrl: `${site}/pedido/${orderId}`,
    });
    await sendEmail({ to: data.o.email!, ...email, idempotencyKey: `pedido-${tag}-${orderId}` });
  } catch (err) {
    console.error(`[email] pedido ${orderId}:`, err);
  }
}
