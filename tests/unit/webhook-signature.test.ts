import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { verifyWebhookSignature } = await import("@/lib/payments/mercadopago");

const secret = "segredo-de-teste";
const now = 1_800_000_000_000;
const ts = String(now / 1000);

function sign(dataId: string, requestId: string, t = ts) {
  const v1 = createHmac("sha256", secret).update(`id:${dataId};request-id:${requestId};ts:${t};`).digest("hex");
  return `ts=${t},v1=${v1}`;
}

describe("verifyWebhookSignature", () => {
  it("aceita assinatura correta", () => {
    expect(
      verifyWebhookSignature({ signature: sign("123", "req-1"), requestId: "req-1", dataId: "123", secret, now }),
    ).toBe(true);
  });

  it("recusa id, request-id ou segredo diferentes", () => {
    const signature = sign("123", "req-1");
    expect(verifyWebhookSignature({ signature, requestId: "req-1", dataId: "999", secret, now })).toBe(false);
    expect(verifyWebhookSignature({ signature, requestId: "req-2", dataId: "123", secret, now })).toBe(false);
    expect(verifyWebhookSignature({ signature, requestId: "req-1", dataId: "123", secret: "outro", now })).toBe(false);
  });

  it("recusa cabeçalho ausente, malformado ou antigo (replay)", () => {
    expect(verifyWebhookSignature({ signature: null, requestId: "r", dataId: "1", secret, now })).toBe(false);
    expect(verifyWebhookSignature({ signature: "lixo", requestId: "r", dataId: "1", secret, now })).toBe(false);
    const old = sign("123", "req-1", String(now / 1000 - 3600));
    expect(verifyWebhookSignature({ signature: old, requestId: "req-1", dataId: "123", secret, now })).toBe(false);
  });
});
