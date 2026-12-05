import { describe, expect, it } from "vitest";
import { priceDisplay } from "./pricing";

describe("priceDisplay", () => {
  it("aplica 5% de desconto no Pix", () => {
    expect(priceDisplay(20000).pixCents).toBe(19000);
  });

  it("parcela em até 6x sem juros", () => {
    expect(priceDisplay(29990).installments).toEqual({ count: 6, valueCents: 4999 });
  });

  it("não parcela abaixo de R$ 10 por parcela", () => {
    expect(priceDisplay(2500).installments).toEqual({ count: 2, valueCents: 1250 });
    expect(priceDisplay(900).installments).toEqual({ count: 1, valueCents: 900 });
  });

  it("calcula o desconto sobre o preço antigo", () => {
    const p = priceDisplay(14990, 29990);
    expect(p.oldCents).toBe(29990);
    expect(p.discount).toBe(50);
  });

  it("ignora preço antigo menor ou igual ao atual", () => {
    const p = priceDisplay(10000, 10000);
    expect(p.oldCents).toBeNull();
    expect(p.discount).toBe(0);
  });
});
