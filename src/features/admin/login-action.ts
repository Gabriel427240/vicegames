"use server";

import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { withDb } from "@/db";
import { createClient } from "@/lib/supabase/server";

export type AdminLoginState = { ok: boolean; message: string } | null;

/** Mesma resposta para qualquer e-mail: não revela quem é administrador. */
const SENT = "Se este e-mail for de um administrador, o link de acesso chega em instantes. Abra-o neste navegador.";

/**
 * Entrada do painel: manda o link mágico só para contas com papel admin.
 * Não cria conta nova e não envia nada para clientes.
 */
export async function sendAdminLink(_prev: AdminLoginState, form: FormData): Promise<AdminLoginState> {
  const parsed = z.email().safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { ok: false, message: "Digite um e-mail válido." };
  const email = parsed.data;

  const rows = await withDb((db) =>
    db.execute(sql`
      select 1 from auth.users u join profiles p on p.id = u.id
      where lower(u.email) = ${email} and p.role = 'admin' limit 1`),
  );
  if (rows === null) return { ok: false, message: "Banco de dados indisponível." };
  if ((rows as unknown as unknown[]).length === 0) return { ok: true, message: SENT };

  const h = await headers();
  const origin = h.get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const callback = new URL("/auth/callback", origin);
  callback.searchParams.set("next", "/admin");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: callback.toString(), shouldCreateUser: false },
  });
  if (error) {
    const tooMany = error.status === 429 || /rate|limit/i.test(error.message);
    console.error("[admin] link de acesso:", error.message);
    return {
      ok: false,
      message: tooMany ? "Muitas tentativas. Espere um minuto e tente de novo." : "Não foi possível enviar o link agora.",
    };
  }
  return { ok: true, message: SENT };
}
