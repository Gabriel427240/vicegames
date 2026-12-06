/**
 * Datas dos formulários do admin (<input type="datetime-local">) no horário de Brasília.
 * O Brasil não tem horário de verão desde 2019: o fuso é fixo em UTC−3.
 */
const OFFSET = "-03:00";
const TZ = "America/Sao_Paulo";

/** "2026-12-24T18:00" (horário de Brasília) → Date. Vazio ou inválido → null. */
export function fromBrasiliaInput(value: string | null | undefined): Date | null {
  const v = (value ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const d = new Date(`${v}:00${OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Date → "2026-12-24T18:00" no horário de Brasília (para preencher o campo). */
export function toBrasiliaInput(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** "24/12/2026 18:00" no horário de Brasília. */
export function formatBrasilia(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, dateStyle: "short", timeStyle: "short" }).format(new Date(date));
}
