import "server-only";
import { sql } from "drizzle-orm";
import type { User } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { withDb } from "@/db";
import { getUser } from "@/features/auth/session";
import { createClient } from "@/lib/supabase/server";

/** A conta logada é admin? (consulta o banco; o papel nunca vem do cliente). */
export async function isAdmin(userId: string): Promise<boolean> {
  const rows = await withDb((db) =>
    db.execute(sql`select role from profiles where id = ${userId}`),
  );
  return (rows as unknown as { role: string }[] | null)?.[0]?.role === "admin";
}

/**
 * A sessão passou pelo segundo fator (código do app autenticador)?
 * O nível vem do token já validado por getUser() na mesma requisição.
 */
export async function hasSecondFactor(): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return data?.currentLevel === "aal2";
}

/**
 * Exige admin com 2 fatores. Sem login, ou logado com conta de cliente: entrada do painel
 * (/admin/entrar). Admin que ainda não digitou o código do app: /admin/verificar.
 */
export async function requireAdmin(): Promise<User> {
  const user = await getUser();
  if (!user) redirect("/admin/entrar");
  if (!(await isAdmin(user.id))) redirect("/admin/entrar?sem-acesso=1");
  if (!(await hasSecondFactor())) redirect("/admin/verificar");
  return user;
}

/** Para Server Actions: lança erro se não for admin com 2 fatores (nunca confiar só na página). */
export async function assertAdmin(): Promise<User> {
  const user = await getUser();
  if (!user || !(await isAdmin(user.id)) || !(await hasSecondFactor())) throw new Error("Acesso negado.");
  return user;
}

/** Registra uma ação do admin em audit_logs. */
export async function logAdmin(
  actorId: string,
  action: string,
  entity: string,
  entityId: string | null,
  data?: unknown,
) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim().slice(0, 45) || null;
  await withDb((db) =>
    db.execute(sql`
      insert into audit_logs (actor_id, action, entity, entity_id, data, ip)
      values (${actorId}, ${action}, ${entity}, ${entityId}, ${data === undefined ? null : JSON.stringify(data)}::jsonb, ${ip})`),
  );
}
