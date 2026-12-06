"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getUser } from "@/features/auth/session";
import { createClient } from "@/lib/supabase/server";
import { isAdmin, logAdmin } from "./guard";

export type EnrollResult = { ok: true; factorId: string; qrCode: string; secret: string } | { ok: false; message: string };
export type VerifyState = { ok: boolean; message: string } | null;

/** Só admin logado (1º fator) chega aqui. */
async function adminSession() {
  const user = await getUser();
  if (!user || !(await isAdmin(user.id))) return null;
  return { user, supabase: await createClient() };
}

/**
 * Primeiro acesso: gera o QR Code do app autenticador.
 * Tentativas abandonadas (fator não confirmado) são descartadas antes.
 */
export async function startEnroll(): Promise<EnrollResult> {
  const s = await adminSession();
  if (!s) return { ok: false, message: "Sessão expirada. Entre de novo." };
  const { data: list } = await s.supabase.auth.mfa.listFactors();
  if (list?.totp.some((f) => f.status === "verified")) {
    return { ok: false, message: "O app autenticador já está configurado. Digite o código dele." };
  }
  for (const f of list?.all ?? []) {
    if (f.factor_type === "totp" && f.status !== "verified") await s.supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await s.supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `Painel ${new Date().toISOString().slice(0, 10)}`,
    issuer: "Vice Games Admin",
  });
  if (error || !data) {
    console.error("[admin] 2FA enroll:", error?.message);
    return { ok: false, message: "Não foi possível gerar o QR Code agora." };
  }
  return { ok: true, factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

const codeSchema = z.string().regex(/^\d{6}$/, "O código tem 6 números.");

/** Confere o código de 6 dígitos (no cadastro do app e em todo acesso ao painel). */
export async function verifyCode(_prev: VerifyState, form: FormData): Promise<VerifyState> {
  const s = await adminSession();
  if (!s) redirect("/admin/entrar");
  const code = codeSchema.safeParse(String(form.get("code") ?? "").replace(/\s/g, ""));
  if (!code.success) return { ok: false, message: code.error.issues[0]!.message };
  const factorId = String(form.get("factorId") ?? "");
  const { data: list } = await s.supabase.auth.mfa.listFactors();
  const factor = list?.all.find((f) => f.id === factorId && f.factor_type === "totp");
  if (!factor) return { ok: false, message: "Configuração do app não encontrada. Recarregue a página." };

  const { error } = await s.supabase.auth.mfa.challengeAndVerify({ factorId, code: code.data });
  if (error) {
    const tooMany = error.status === 429 || /rate|limit/i.test(error.message);
    await logAdmin(s.user.id, "admin.2fa.fail", "user", s.user.id).catch(() => {});
    return {
      ok: false,
      message: tooMany ? "Muitas tentativas. Espere um minuto." : "Código incorreto ou vencido. Confira o horário do celular e tente o código atual.",
    };
  }
  await logAdmin(s.user.id, factor.status === "verified" ? "admin.login" : "admin.2fa.enroll", "user", s.user.id);
  redirect("/admin");
}
