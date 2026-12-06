import "server-only";
import { randomUUID } from "node:crypto";
import type { GatewayPayment, PaymentGateway, PixCharge } from "./types";

/**
 * Pagamento SIMULADO para desenvolver sem credenciais do Mercado Pago.
 * Nunca é usado em produção (ver getGateway). A aprovação é feita por um botão
 * na página do pedido, que chama a mesma rotina de entrega do webhook real.
 */
export class SimulatedGateway implements PaymentGateway {
  readonly name = "simulado" as const;

  async createPix(input: Parameters<PaymentGateway["createPix"]>[0]): Promise<PixCharge> {
    const id = `sim_${randomUUID()}`;
    return {
      gateway: this.name,
      gatewayPaymentId: id,
      status: "pending",
      amountCents: input.amountCents,
      qrCode: `00020126SIMULADO-VICEGAMES-${input.orderId}-${input.amountCents}5204000053039865802BR6304TEST`,
      qrCodeBase64: null,
      expiresAt: input.expiresAt.toISOString(),
      raw: { simulated: true, orderId: input.orderId },
    };
  }

  /** O estado real fica na tabela payments; aqui não há API externa para consultar. */
  async getPayment(): Promise<GatewayPayment | null> {
    return null;
  }
}
