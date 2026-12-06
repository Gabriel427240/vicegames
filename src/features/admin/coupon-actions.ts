"use server";

import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { withDb } from "@/db";
import { normalizeCouponCode } from "@/features/cart/coupon";
import { fromBrasiliaInput } from "@/lib/utils/datetime";
import { parseBRL } from "@/lib/utils/money";
import type { FormState } from "./catalog-actions";
import { assertAdmin, logAdmin } from "./guard";

const couponSchema = z.object({
  id: z.uuid().optional(),
  code: z
    .string()
    .transform(normalizeCouponCode)
    .refine((v) => /^[A-Z0-9_-]{3,40}$/.test(v), "Código: 3 a 40 letras, números, - ou _ (sem espaços)."),
  type: z.enum(["percent", "fixed"]),
  value: z.string().trim().min(1, "Informe o valor do desconto."),
  minSubtotal: z.string().trim(),
  validFrom: z.string().trim(),
  validUntil: z.string().trim(),
  usageLimit: z
    .string()
    .trim()
    .refine((v) => !v || (/^\d+$/.test(v) && Number(v) > 0 && Number(v) <= 1_000_000), "Limite de usos inválido."),
  active: z.boolean(),
});

/** "10" ou "12,5" (%) → pontos-base. */
function parsePercent(input: string): number | null {
  const n = Number(input.replace("%", "").replace(",", ".").trim());
  if (!Number.isFinite(n) || n <= 0 || n > 100) return null;
  const bp = Math.round(n * 100);
  return bp > 0 ? bp : null;
}

export async function saveCoupon(_prev: FormState, form: FormData): Promise<FormState> {
  const admin = await assertAdmin();
  const parsed = couponSchema.safeParse({
    id: form.get("id") || undefined,
    code: String(form.get("code") ?? ""),
    type: form.get("type"),
    value: String(form.get("value") ?? ""),
    minSubtotal: String(form.get("minSubtotal") ?? ""),
    validFrom: String(form.get("validFrom") ?? ""),
    validUntil: String(form.get("validUntil") ?? ""),
    usageLimit: String(form.get("usageLimit") ?? ""),
    active: form.get("active") === "on",
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const c = parsed.data;

  const value = c.type === "percent" ? parsePercent(c.value) : parseBRL(c.value);
  if (!value || value <= 0) {
    return { ok: false, message: c.type === "percent" ? "Percentual entre 0,01 e 100." : "Valor do desconto inválido." };
  }
  const minSubtotal = c.minSubtotal ? parseBRL(c.minSubtotal) : 0;
  if (minSubtotal === null || minSubtotal < 0) return { ok: false, message: "Compra mínima inválida." };
  const from = c.validFrom ? fromBrasiliaInput(c.validFrom) : null;
  const until = c.validUntil ? fromBrasiliaInput(c.validUntil) : null;
  if ((c.validFrom && !from) || (c.validUntil && !until)) return { ok: false, message: "Data inválida." };
  if (from && until && until <= from) return { ok: false, message: "O fim da validade precisa ser depois do início." };
  const limit = c.usageLimit ? Number(c.usageLimit) : null;

  let id = c.id ?? null;
  try {
    const rows = await withDb(async (db) => {
      if (id) {
        return db.execute(sql`
          update coupons set code = ${c.code}, type = ${c.type}, value = ${value}, min_subtotal_cents = ${minSubtotal},
            valid_from = ${from?.toISOString() ?? null}, valid_until = ${until?.toISOString() ?? null},
            usage_limit = ${limit}, active = ${c.active}
          where id = ${id} returning id`);
      }
      return db.execute(sql`
        insert into coupons (code, type, value, min_subtotal_cents, valid_from, valid_until, usage_limit, active)
        values (${c.code}, ${c.type}, ${value}, ${minSubtotal}, ${from?.toISOString() ?? null}, ${until?.toISOString() ?? null}, ${limit}, ${c.active})
        returning id`);
    });
    const saved = (rows as unknown as { id: string }[] | null)?.[0];
    if (!saved) return { ok: false, message: rows === null ? "Banco de dados indisponível." : "Cupom não encontrado." };
    id = saved.id;
  } catch (err) {
    if (String(err).includes("coupons_code_unique") || String(err).includes("duplicate key")) {
      return { ok: false, message: `Já existe um cupom ${c.code}.` };
    }
    console.error("[admin] salvar cupom:", err);
    return { ok: false, message: "Não foi possível salvar o cupom." };
  }

  await logAdmin(admin.id, c.id ? "coupon.update" : "coupon.create", "coupon", id, {
    code: c.code,
    type: c.type,
    value,
    active: c.active,
  });
  revalidatePath("/admin/cupons");
  if (!c.id) redirect(`/admin/cupons/${id}?criado=1`);
  return { ok: true, message: "Cupom atualizado." };
}

/** Liga ou desliga o cupom sem abrir o formulário. */
export async function toggleCoupon(id: string, active: boolean): Promise<{ ok: boolean; message: string }> {
  const admin = await assertAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Cupom inválido." };
  await withDb((db) => db.execute(sql`update coupons set active = ${active} where id = ${id}`));
  await logAdmin(admin.id, active ? "coupon.activate" : "coupon.deactivate", "coupon", id);
  revalidatePath("/admin/cupons");
  revalidatePath(`/admin/cupons/${id}`);
  return { ok: true, message: active ? "Cupom ativado." : "Cupom desativado." };
}

/** Apaga só cupom nunca usado em pedido; os demais ficam no histórico (desative). */
export async function deleteCoupon(id: string): Promise<{ ok: boolean; message: string }> {
  const admin = await assertAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Cupom inválido." };
  const rows = await withDb((db) =>
    db.execute(sql`
      delete from coupons c where c.id = ${id}
        and not exists (select 1 from orders o where o.coupon_id = c.id)
      returning code`),
  );
  const deleted = (rows as unknown as { code: string }[] | null)?.[0];
  if (!deleted) return { ok: false, message: "Este cupom já foi usado em pedidos. Desative em vez de apagar." };
  await logAdmin(admin.id, "coupon.delete", "coupon", id, { code: deleted.code });
  revalidatePath("/admin/cupons");
  redirect("/admin/cupons");
}
