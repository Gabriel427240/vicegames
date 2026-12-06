import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { GatewayPayment, GatewayStatus, PaymentGateway, PixCharge } from "./types";

/**
 * Mercado Pago (Checkout Transparente) pela API REST, sem SDK.
 * Documentação: https://www.mercadopago.com.br/developers/pt/reference/payments/_payments/post
 */
const API = "https://api.mercadopago.com";

const STATUS: Record<string, GatewayStatus> = {
  pending: "pending",
  in_process: "pending",
  authorized: "pending",
  approved: "approved",
  rejected: "rejected",
  cancelled: "cancelled",
  refunded: "refunded",
  charged_back: "charged_back",
};

type MpPayment = {
  id: number;
  status: string;
  transaction_amount: number;
  external_reference: string | null;
  date_of_expiration?: string;
  point_of_interaction?: {
    transaction_data?: { qr_code?: string; qr_code_base64?: string; ticket_url?: string };
  };
};

const toCents = (amount: number) => Math.round(amount * 100);

export class MercadoPagoGateway implements PaymentGateway {
  readonly name = "mercadopago" as const;
  constructor(private readonly accessToken: string) {}

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
      cache: "no-store",
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Mercado Pago ${res.status} em ${path}: ${body.slice(0, 300)}`);
    }
    return (await res.json()) as T;
  }

  async createPix(input: Parameters<PaymentGateway["createPix"]>[0]): Promise<PixCharge> {
    const p = await this.request<MpPayment>("/v1/payments", {
      method: "POST",
      // Mesmo pedido nunca gera duas cobranças.
      headers: { "X-Idempotency-Key": `pix-${input.orderId}` },
      body: JSON.stringify({
        transaction_amount: input.amountCents / 100,
        description: input.description,
        payment_method_id: "pix",
        external_reference: input.orderId,
        date_of_expiration: input.expiresAt.toISOString().replace("Z", "-00:00"),
        notification_url: process.env.NEXT_PUBLIC_SITE_URL
          ? `${process.env.NEXT_PUBLIC_SITE_URL}/api/webhooks/mercadopago`
          : undefined,
        payer: {
          email: input.payer.email,
          first_name: input.payer.firstName,
          last_name: input.payer.lastName,
          identification: { type: "CPF", number: input.payer.cpf },
        },
      }),
    });
    const tx = p.point_of_interaction?.transaction_data;
    if (!tx?.qr_code) throw new Error("Mercado Pago não devolveu o código Pix.");
    return {
      gateway: this.name,
      gatewayPaymentId: String(p.id),
      status: STATUS[p.status] ?? "pending",
      amountCents: toCents(p.transaction_amount),
      qrCode: tx.qr_code,
      qrCodeBase64: tx.qr_code_base64 ?? null,
      expiresAt: p.date_of_expiration ?? input.expiresAt.toISOString(),
      raw: p,
    };
  }

  async getPayment(id: string): Promise<GatewayPayment | null> {
    if (!/^\d+$/.test(id)) return null;
    const p = await this.request<MpPayment>(`/v1/payments/${id}`);
    return {
      gatewayPaymentId: String(p.id),
      status: STATUS[p.status] ?? "pending",
      amountCents: toCents(p.transaction_amount),
      orderId: p.external_reference,
      raw: p,
    };
  }
}

/**
 * Valida a assinatura do webhook (cabeçalho x-signature: "ts=...,v1=...").
 * Manifesto: "id:{data.id};request-id:{x-request-id};ts:{ts};"
 * https://www.mercadopago.com.br/developers/pt/docs/your-integrations/notifications/webhooks
 */
export function verifyWebhookSignature(input: {
  signature: string | null;
  requestId: string | null;
  dataId: string;
  secret: string;
  /** Tolerância do carimbo de tempo, em segundos. */
  toleranceSec?: number;
  now?: number;
}): boolean {
  if (!input.signature) return false;
  const parts = Object.fromEntries(
    input.signature.split(",").map((kv) => kv.trim().split("=", 2) as [string, string]),
  );
  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1 || !/^[0-9a-f]+$/i.test(v1)) return false;

  const tolerance = input.toleranceSec ?? 15 * 60;
  const tsSec = Number(ts) > 1e12 ? Number(ts) / 1000 : Number(ts);
  const nowSec = (input.now ?? Date.now()) / 1000;
  if (!Number.isFinite(tsSec) || Math.abs(nowSec - tsSec) > tolerance) return false;

  let manifest = `id:${input.dataId.toLowerCase()};`;
  if (input.requestId) manifest += `request-id:${input.requestId};`;
  manifest += `ts:${ts};`;
  const expected = createHmac("sha256", input.secret).update(manifest).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(v1, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
