import { applyPercentOff, discountPercent, installmentValue } from "@/lib/utils/money";

/**
 * Regras comerciais de exibição de preço.
 * O checkout (Fase 2) usa estas mesmas funções no servidor para cobrar.
 */

/** Desconto no Pix, em pontos-base (500 = 5%). */
export const PIX_DISCOUNT_BP = 500;

/** Parcelas sem juros no cartão. */
export const MAX_INSTALLMENTS = 6;

/** Parcela mínima, em centavos, para oferecer parcelamento. */
export const MIN_INSTALLMENT_CENTS = 1_000;

export type PriceDisplay = {
  /** Preço cheio (cartão). */
  cardCents: number;
  /** Preço no Pix, já com desconto. */
  pixCents: number;
  /** Preço "de", quando há promoção. */
  oldCents: number | null;
  /** Percentual de desconto sobre o preço "de" (0 se não houver). */
  discount: number;
  /** Número de parcelas sem juros e o valor de cada uma. */
  installments: { count: number; valueCents: number };
};

export function priceDisplay(cardCents: number, oldCents: number | null = null): PriceDisplay {
  const count = Math.max(
    1,
    Math.min(MAX_INSTALLMENTS, Math.floor(cardCents / MIN_INSTALLMENT_CENTS)),
  );
  const validOld = oldCents !== null && oldCents > cardCents ? oldCents : null;
  return {
    cardCents,
    pixCents: applyPercentOff(cardCents, PIX_DISCOUNT_BP),
    oldCents: validOld,
    discount: validOld ? discountPercent(validOld, cardCents) : 0,
    installments: { count, valueCents: installmentValue(cardCents, count) },
  };
}
