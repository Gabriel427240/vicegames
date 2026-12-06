"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { notifyOrderPaid } from "@/features/orders/notify";
import { cancelOrder, deliverWaiting } from "@/features/orders/service";
import { assertAdmin, logAdmin } from "./guard";

const id = z.uuid();

export type ActionResult = { ok: boolean; message: string };

/** Cancela pedido pendente e devolve as chaves reservadas ao estoque. */
export async function adminCancelOrder(orderId: string): Promise<ActionResult> {
  const admin = await assertAdmin();
  if (!id.safeParse(orderId).success) return { ok: false, message: "Pedido inválido." };
  await cancelOrder(orderId);
  await logAdmin(admin.id, "order.cancel", "order", orderId);
  revalidatePath(`/admin/pedidos/${orderId}`);
  return { ok: true, message: "Pedido cancelado (se ainda estava pendente)." };
}

/** Tenta entregar itens pagos que ficaram sem chave. */
export async function adminDeliverOrder(orderId: string): Promise<ActionResult> {
  const admin = await assertAdmin();
  if (!id.safeParse(orderId).success) return { ok: false, message: "Pedido inválido." };
  const changed = await deliverWaiting({ orderId });
  for (const c of changed) await notifyOrderPaid(c.orderId, c.result, "chave");
  await logAdmin(admin.id, "order.deliver", "order", orderId, { changed: changed.length });
  revalidatePath(`/admin/pedidos/${orderId}`);
  return changed.length
    ? { ok: true, message: "Chaves entregues e cliente avisado por e-mail." }
    : {
        ok: false,
        message: "Sem chaves disponíveis para os itens pendentes. Importe chaves primeiro.",
      };
}

/** Reenvia o e-mail de pagamento confirmado. */
export async function adminResendEmail(orderId: string): Promise<ActionResult> {
  const admin = await assertAdmin();
  if (!id.safeParse(orderId).success) return { ok: false, message: "Pedido inválido." };
  await notifyOrderPaid(orderId, "entregue", "chave");
  await logAdmin(admin.id, "order.resend_email", "order", orderId);
  return { ok: true, message: "E-mail reenviado." };
}
