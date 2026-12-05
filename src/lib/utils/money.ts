/**
 * Utilitários de dinheiro. Todo valor é inteiro em centavos.
 * Cálculos de preço que valem para cobrança rodam só no servidor;
 * estas funções são puras e podem ser usadas nos dois lados para exibir.
 */

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function assertCents(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`Valor em centavos inválido: ${value}`);
  }
}

/** 12990 -> "R$ 129,90" */
export function formatBRL(cents: number): string {
  assertCents(cents);
  // Intl usa espaço não separável entre "R$" e o número; normalizamos para espaço comum.
  return brl.format(cents / 100).replace(/ /g, " ");
}

/** Aplica desconto percentual em pontos-base (300 = 3%), arredondando para o centavo mais próximo. */
export function applyPercentOff(cents: number, basisPoints: number): number {
  assertCents(cents);
  if (!Number.isInteger(basisPoints) || basisPoints < 0 || basisPoints > 10_000) {
    throw new RangeError(`Desconto inválido: ${basisPoints}`);
  }
  return cents - Math.round((cents * basisPoints) / 10_000);
}

/** Percentual de desconto entre preço antigo e atual, arredondado para baixo (ex.: 33). */
export function discountPercent(oldCents: number, currentCents: number): number {
  assertCents(oldCents);
  assertCents(currentCents);
  if (oldCents === 0 || currentCents >= oldCents) return 0;
  return Math.floor(((oldCents - currentCents) / oldCents) * 100);
}

/** Valor de cada parcela sem juros, com o resto somado na primeira (exibição). */
export function installmentValue(cents: number, installments: number): number {
  assertCents(cents);
  if (!Number.isInteger(installments) || installments < 1) {
    throw new RangeError(`Parcelas inválidas: ${installments}`);
  }
  return Math.ceil(cents / installments);
}
