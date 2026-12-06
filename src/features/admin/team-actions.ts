"use server";

import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { withDb } from "@/db";
import { createAdminClient } from "@/lib/supabase/admin";
import type { FormState } from "./catalog-actions";
import { assertAdmin, logAdmin } from "./guard";

/**
 * Dá acesso ao painel para um e-mail. Sem conta ainda: cria a conta (já confirmada, sem senha).
 * A pessoa entra por /admin/entrar e cadastra o app autenticador no primeiro acesso.
 */
export async function addAdmin(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertAdmin();
  const parsed = z.email().safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { ok: false, message: "Digite um e-mail válido." };
  const email = parsed.data;

  const found = (await withDb((db) =>
    db.execute(sql`select u.id, p.role from auth.users u left join profiles p on p.id = u.id where lower(u.email) = ${email}`),
  )) as unknown as { id: string; role: string | null }[] | null;
  if (found === null) return { ok: false, message: "Banco de dados indisponível." };

  let userId = found[0]?.id;
  if (found[0]?.role === "admin") return { ok: false, message: `${email} já é admin.` };
  if (!userId) {
    const { data, error } = await createAdminClient().auth.admin.createUser({ email, email_confirm: true });
    if (error || !data.user) {
      console.error("[admin] criar admin:", error?.message);
      return { ok: false, message: "Não foi possível criar a conta agora." };
    }
    userId = data.user.id;
  }
  await withDb((db) => db.execute(sql`update profiles set role = 'admin', updated_at = now() where id = ${userId}`));
  await logAdmin(me.id, "admin.grant", "user", userId, { email });
  revalidatePath("/admin/equipe");
  return { ok: true, message: `${email} agora é admin. Mande o link de acesso para a pessoa.` };
}

/** Tira o acesso ao painel (a conta continua existindo como cliente). */
export async function removeAdmin(userId: string): Promise<{ ok: boolean; message: string }> {
  const me = await assertAdmin();
  if (!z.uuid().safeParse(userId).success) return { ok: false, message: "Conta inválida." };
  if (userId === me.id) return { ok: false, message: "Você não pode tirar o seu próprio acesso." };
  await withDb((db) => db.execute(sql`update profiles set role = 'customer', updated_at = now() where id = ${userId}`));
  // Derruba as sessões abertas dessa pessoa.
  await withDb((db) => db.execute(sql`delete from auth.sessions where user_id = ${userId}`)).catch(() => {});
  await logAdmin(me.id, "admin.revoke", "user", userId);
  revalidatePath("/admin/equipe");
  return { ok: true, message: "Acesso removido." };
}

/** Celular perdido ou trocado: apaga o app autenticador; a pessoa cadastra de novo no próximo acesso. */
export async function resetAdmin2fa(userId: string): Promise<{ ok: boolean; message: string }> {
  const me = await assertAdmin();
  if (!z.uuid().safeParse(userId).success) return { ok: false, message: "Conta inválida." };
  if (userId === me.id) return { ok: false, message: "Peça para outro admin redefinir o seu." };
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.mfa.listFactors({ userId });
  if (error) return { ok: false, message: "Não foi possível ler a configuração." };
  for (const f of data.factors) await admin.auth.admin.mfa.deleteFactor({ userId, id: f.id });
  await withDb((db) => db.execute(sql`delete from auth.sessions where user_id = ${userId}`)).catch(() => {});
  await logAdmin(me.id, "admin.2fa.reset", "user", userId);
  revalidatePath("/admin/equipe");
  return { ok: true, message: "2FA redefinido. No próximo acesso a pessoa lê um novo QR Code." };
}
