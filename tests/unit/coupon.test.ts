import { describe, expect, it } from "vitest";
import { couponLabel, evaluateCoupon, MIN_ORDER_CENTS, normalizeCouponCode, type CouponRow } from "@/features/cart/coupon";

const now = new Date("2026-12-06T12:00:00Z");
const base: CouponRow = {
  id: "c1",
  code: "VICE10",
  type: "percent",
  value: 1000,
  min_subtotal_cents: 0,
  valid_from: null,
  valid_until: null,
  usage_limit: null,
  used_count: 0,
  active: true,
};

describe("evaluateCoupon", () => {
  it("calcula desconto percentual em centavos", () => {
    expect(evaluateCoupon(base, 19990, now)).toEqual({ ok: true, discountCents: 1999 });
  });

  it("calcula desconto fixo", () => {
    expect(evaluateCoupon({ ...base, type: "fixed", value: 2000 }, 19990, now)).toEqual({ ok: true, discountCents: 2000 });
  });

  it("nunca deixa o pedido abaixo do mínimo", () => {
    const r = evaluateCoupon({ ...base, type: "fixed", value: 50000 }, 19990, now);
    expect(r).toEqual({ ok: true, discountCents: 19990 - MIN_ORDER_CENTS });
    const full = evaluateCoupon({ ...base, value: 10000 }, 5000, now);
    expect(full).toEqual({ ok: true, discountCents: 5000 - MIN_ORDER_CENTS });
  });

  it("recusa cupom inexistente ou inativo", () => {
    expect(evaluateCoupon(null, 19990, now).ok).toBe(false);
    expect(evaluateCoupon({ ...base, active: false }, 19990, now).ok).toBe(false);
  });

  it("respeita a validade", () => {
    expect(evaluateCoupon({ ...base, valid_from: "2026-12-07T00:00:00Z" }, 19990, now)).toMatchObject({ ok: false, message: expect.stringContaining("ainda não") });
    expect(evaluateCoupon({ ...base, valid_until: new Date("2026-12-05T00:00:00Z") }, 19990, now)).toMatchObject({ ok: false, message: expect.stringContaining("expirou") });
    expect(evaluateCoupon({ ...base, valid_until: "2026-12-31T00:00:00Z" }, 19990, now).ok).toBe(true);
  });

  it("respeita o limite de usos", () => {
    expect(evaluateCoupon({ ...base, usage_limit: 10, used_count: 10 }, 19990, now)).toMatchObject({ ok: false, message: expect.stringContaining("esgotou") });
    expect(evaluateCoupon({ ...base, usage_limit: 10, used_count: 9 }, 19990, now).ok).toBe(true);
  });

  it("exige o subtotal mínimo", () => {
    const r = evaluateCoupon({ ...base, min_subtotal_cents: 20000 }, 19990, now);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/a partir de R\$\s?200,00/);
  });

  it("recusa quando não sobra desconto", () => {
    expect(evaluateCoupon(base, MIN_ORDER_CENTS, now).ok).toBe(false);
  });
});

describe("normalizeCouponCode e couponLabel", () => {
  it("normaliza o código digitado", () => {
    expect(normalizeCouponCode("  vice 10 ")).toBe("VICE10");
  });
  it("descreve o benefício", () => {
    expect(couponLabel("percent", 1000)).toBe("10% off");
    expect(couponLabel("percent", 1250)).toBe("12,5% off");
    expect(couponLabel("fixed", 2000)).toMatch(/R\$\s?20,00 off/);
  });
});
