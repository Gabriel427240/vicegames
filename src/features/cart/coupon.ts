import { applyPercentOff, formatBRL } from "@/lib/utils/money";

/** Cupom como está no banco (só o servidor lê esta tabela). */
export type CouponRow = {
  id: string;
  code: string;
  type: "percent" | "fixed";
  /** percent: pontos-base (1000 = 10%). fixed: centavos. */
  value: number;
  min_subtotal_cents: number;
  valid_from: Date | string | null;
  valid_until: Date | string | null;
  usage_limit: number | null;
  used_count: number;
  active: boolean;
};

/** O cupom nunca deixa o pedido abaixo disto (o gateway não cobra valores ínfimos). */
export const MIN_ORDER_CENTS = 100;

export type CouponResult = { ok: true; discountCents: number } | { ok: false; message: string };

/** Código digitado pelo cliente → formato salvo (maiúsculas, sem espaços). */
export function normalizeCouponCode(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "").slice(0, 40);
}

/** Valida o cupom para um subtotal (em centavos) e calcula o desconto. */
export function evaluateCoupon(coupon: CouponRow | null | undefined, subtotalCents: number, now = new Date()): CouponResult {
  if (!coupon || !coupon.active) return { ok: false, message: "Cupom inválido ou encerrado." };
  if (coupon.valid_from && new Date(coupon.valid_from) > now) return { ok: false, message: "Este cupom ainda não está valendo." };
  if (coupon.valid_until && new Date(coupon.valid_until) < now) return { ok: false, message: "Este cupom expirou." };
  if (coupon.usage_limit !== null && Number(coupon.used_count) >= Number(coupon.usage_limit)) {
    return { ok: false, message: "Este cupom esgotou." };
  }
  const min = Number(coupon.min_subtotal_cents);
  if (subtotalCents < min) return { ok: false, message: `Cupom válido para compras a partir de ${formatBRL(min)}.` };

  const value = Number(coupon.value);
  const raw = coupon.type === "percent" ? subtotalCents - applyPercentOff(subtotalCents, value) : value;
  const discountCents = Math.min(raw, subtotalCents - MIN_ORDER_CENTS);
  if (discountCents <= 0) return { ok: false, message: "Este cupom não se aplica a este valor." };
  return { ok: true, discountCents };
}

/** Texto curto do benefício: "10% off" ou "R$ 20,00 off". */
export function couponLabel(type: "percent" | "fixed", value: number): string {
  return type === "percent" ? `${(value / 100).toLocaleString("pt-BR")}% off` : `${formatBRL(value)} off`;
}
