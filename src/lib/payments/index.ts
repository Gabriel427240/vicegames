import "server-only";
import { MercadoPagoGateway } from "./mercadopago";
import { SimulatedGateway } from "./simulated";
import type { PaymentGateway } from "./types";

/**
 * Simulação só no `npm run dev` local e sem token do Mercado Pago.
 * Preview e produção usam o mesmo banco: lá, nunca.
 */
export function canSimulate(): boolean {
  return process.env.NODE_ENV === "development" && !process.env.MERCADOPAGO_ACCESS_TOKEN;
}

/** Pagamentos disponíveis neste ambiente. */
export function paymentsEnabled(): boolean {
  return Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN) || canSimulate();
}

/** Gateway em uso: Mercado Pago com access token; sem ele, o simulado (só local). */
export function getGateway(): PaymentGateway {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (token) return new MercadoPagoGateway(token);
  if (canSimulate()) return new SimulatedGateway();
  throw new Error("Pagamentos indisponíveis: MERCADOPAGO_ACCESS_TOKEN ausente.");
}

export type { PaymentGateway } from "./types";
