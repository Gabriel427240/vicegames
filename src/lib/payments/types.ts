export type GatewayStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled"
  | "refunded"
  | "charged_back";

export type Payer = {
  email: string;
  firstName: string;
  lastName: string;
  cpf: string;
};

export type PixCharge = {
  gateway: "mercadopago" | "simulado";
  gatewayPaymentId: string;
  status: GatewayStatus;
  amountCents: number;
  /** Código "copia e cola". */
  qrCode: string;
  /** PNG em base64 (sem o prefixo data:). */
  qrCodeBase64: string | null;
  expiresAt: string;
  raw: unknown;
};

export type GatewayPayment = {
  gatewayPaymentId: string;
  status: GatewayStatus;
  amountCents: number;
  /** Id do pedido (external_reference). */
  orderId: string | null;
  raw: unknown;
};

export interface PaymentGateway {
  readonly name: PixCharge["gateway"];
  createPix(input: {
    orderId: string;
    amountCents: number;
    description: string;
    payer: Payer;
    expiresAt: Date;
  }): Promise<PixCharge>;
  getPayment(gatewayPaymentId: string): Promise<GatewayPayment | null>;
}
