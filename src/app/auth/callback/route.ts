import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/features/auth/safe-next";
import { createClient } from "@/lib/supabase/server";

const OTP_TYPES: EmailOtpType[] = ["magiclink", "email", "signup", "recovery", "invite", "email_change"];

/**
 * Retorno do login, em dois formatos:
 * - `token_hash` + `type` (link do e-mail): funciona mesmo abrindo o e-mail em outro aparelho;
 * - `code` (Google e PKCE): troca o código pela sessão.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));
  // Falha no login do painel volta para a entrada do painel; o resto, para o login da loja.
  const fail = (erro: string) =>
    next.startsWith("/admin")
      ? NextResponse.redirect(`${origin}/admin/entrar?erro=${erro}`)
      : NextResponse.redirect(`${origin}/entrar?erro=${erro}&next=${encodeURIComponent(next)}`);

  const supabase = await createClient();
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    return error ? fail("link") : NextResponse.redirect(`${origin}${next}`);
  }
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return error ? fail("link") : NextResponse.redirect(`${origin}${next}`);
  }
  return fail(searchParams.get("error") ? "google" : "link");
}
