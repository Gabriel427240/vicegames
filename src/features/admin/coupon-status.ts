/** Situação do cupom para o admin, a partir das regras de validade. */
export function couponStatus(c: {
  active: boolean;
  valid_from: Date | string | null;
  valid_until: Date | string | null;
  usage_limit: number | null;
  used_count: number;
}, now = new Date()): { label: string; tone: "ok" | "warn" | "off" } {
  if (!c.active) return { label: "Desativado", tone: "off" };
  if (c.valid_until && new Date(c.valid_until) < now) return { label: "Expirado", tone: "off" };
  if (c.usage_limit !== null && Number(c.used_count) >= Number(c.usage_limit)) return { label: "Esgotado", tone: "off" };
  if (c.valid_from && new Date(c.valid_from) > now) return { label: "Agendado", tone: "warn" };
  return { label: "Valendo", tone: "ok" };
}

export const TONE_CLASS = {
  ok: "bg-success/15 text-success",
  warn: "bg-brand/15 text-brand",
  off: "bg-white/5 text-subtle",
} as const;
