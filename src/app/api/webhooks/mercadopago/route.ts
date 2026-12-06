import { NextResponse, type NextRequest } from "next/server";
import { withDb } from "@/db";
import { notifyOrderPaid } from "@/features/orders/notify";
import { cancelOrder, fulfillOrder, recordPayment } from "@/features/orders/service";
import { getGateway } from "@/lib/payments";
import { verifyWebhookSignature } from "@/lib/payments/mercadopago";

/**
 * Webhook do Mercado Pago. Nunca confia no corpo: valida a assinatura e
 * consulta o pagamento na API antes de entregar qualquer chave.
 * Responde 200 rápido para o MP não reenviar à toa; erros de processamento dão 500 (MP tenta de novo).
 */
export async function POST(request: NextRequest) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!secret || !process.env.MERCADOPAGO_ACCESS_TOKEN) {
    return NextResponse.json({ error: "não configurado" }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as {
    type?: string;
    action?: string;
    data?: { id?: string | number };
  } | null;
  // O id assinado vem na query (data.id); o corpo serve de reserva.
  const dataId = request.nextUrl.searchParams.get("data.id") ?? String(body?.data?.id ?? "");
  const type = request.nextUrl.searchParams.get("type") ?? body?.type;

  if (type !== "payment" || !dataId) return NextResponse.json({ ok: true, ignorado: true });

  const valid = verifyWebhookSignature({
    signature: request.headers.get("x-signature"),
    requestId: request.headers.get("x-request-id"),
    dataId,
    secret,
  });
  if (!valid) return NextResponse.json({ error: "assinatura inválida" }, { status: 401 });

  try {
    const payment = await getGateway().getPayment(dataId);
    if (!payment?.orderId) return NextResponse.json({ ok: true, semPedido: true });
    const orderId = payment.orderId;

    await withDb((db) =>
      recordPayment(db, {
        orderId,
        gateway: "mercadopago",
        gatewayPaymentId: payment.gatewayPaymentId,
        status: payment.status,
        amountCents: payment.amountCents,
        payload: payment.raw,
      }),
    );

    if (payment.status === "approved") {
      const result = await fulfillOrder(orderId, payment.amountCents);
      await notifyOrderPaid(orderId, result);
      if (result === "valor-divergente" || result === "sem-estoque") {
        console.error(`[webhook] pedido ${orderId}: ${result} (revisar manualmente)`);
      }
      return NextResponse.json({ ok: true, resultado: result });
    }
    if (payment.status === "rejected" || payment.status === "cancelled") {
      await cancelOrder(orderId);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[webhook] mercadopago:", err);
    return NextResponse.json({ error: "erro ao processar" }, { status: 500 });
  }
}
