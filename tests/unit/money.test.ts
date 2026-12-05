import { describe, expect, it } from "vitest";
import { applyPercentOff, discountPercent, formatBRL, installmentValue } from "@/lib/utils/money";

describe("formatBRL", () => {
  it("formata centavos em reais", () => {
    expect(formatBRL(12990)).toBe("R$ 129,90");
    expect(formatBRL(0)).toBe("R$ 0,00");
    expect(formatBRL(123456789)).toBe("R$ 1.234.567,89");
  });

  it("rejeita valores que não são centavos inteiros", () => {
    expect(() => formatBRL(10.5)).toThrow(RangeError);
    expect(() => formatBRL(-1)).toThrow(RangeError);
  });
});

describe("applyPercentOff", () => {
  it("aplica 3% de desconto no Pix", () => {
    expect(applyPercentOff(10000, 300)).toBe(9700);
    expect(applyPercentOff(29990, 300)).toBe(29090); // 899,70 de desconto arredonda para 900
  });

  it("mantém o valor com 0% e zera com 100%", () => {
    expect(applyPercentOff(5000, 0)).toBe(5000);
    expect(applyPercentOff(5000, 10_000)).toBe(0);
  });

  it("rejeita desconto fora da faixa", () => {
    expect(() => applyPercentOff(5000, 10_001)).toThrow(RangeError);
  });
});

describe("discountPercent", () => {
  it("calcula o selo de desconto", () => {
    expect(discountPercent(29990, 19990)).toBe(33);
    expect(discountPercent(10000, 10000)).toBe(0);
    expect(discountPercent(0, 0)).toBe(0);
  });
});

describe("installmentValue", () => {
  it("divide arredondando para cima", () => {
    expect(installmentValue(10000, 3)).toBe(3334);
    expect(installmentValue(12000, 12)).toBe(1000);
  });
});
