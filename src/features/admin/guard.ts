import "server-only";
import { sql } from "drizzle-orm";
import type { User } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { withDb } from "@/db";
import { getUser } from "@/features/auth/session";

/** A conta logada é admin? (consulta o banco; o papel nunca vem do cliente). */
export async function isAdmin(userId: string): Promise<boolean> {
  const rows = await withDb((db) =>
    db.execute(sql`select role from profiles where id = ${userId}`),
  );
  return (rows as unknown as { role: string }[] | null)?.[0]?.role === "admin";
}

/**
 * Exige admin. Sem login: vai para /entrar. Logado sem permissão: 404
 * (não revela que o painel existe).
 */
export async function requireAdmin(next = "/admin"): Promise<User> {
  const user = await getUser();
  if (!user) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  if (!(await isAdmin(user.id))) notFound();
  return user;
}

/** Para Server Actions: lança erro se não for admin (nunca confiar só na página). */
export async function assertAdmin(): Promise<User> {
  const user = await getUser();
  if (!user || !(await isAdmin(user.id))) throw new Error("Acesso negado.");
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
