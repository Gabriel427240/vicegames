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

/** "R$ 1.299,90", "1299,9" ou "1299.90" -> 129990. Devolve null se inválido. */
export function parseBRL(input: string): number | null {
  const clean = input.replace(/R\$|\s/g, "").trim();
  if (!clean) return null;
  // Com vírgula: padrão brasileiro (ponto = milhar). Sem vírgula: ponto é decimal.
  const normalized = clean.includes(",") ? clean.replace(/\./g, "").replace(",", ".") : clean;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const cents = Math.round(Number(normalized) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

/** 129990 -> "1299,90" (para preencher campos de formulário). */
export function centsToInput(cents: number | null): string {
  if (cents === null) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}
