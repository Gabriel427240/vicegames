import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getProfile, isProfileComplete } from "@/features/auth/profile";
import { safeNext } from "@/features/auth/safe-next";
import { createClient } from "@/lib/supabase/server";

const OTP_TYPES: EmailOtpType[] = ["magiclink", "email", "signup", "recovery", "invite", "email_change"];

/**
 * Retorno dos links de e-mail e do Google:
 * - `token_hash` + `type`: confirmação do cadastro, recuperação de senha e entrada do admin;
 * - `code` (Google e PKCE): troca o código pela sessão.
 * Cliente com cadastro incompleto (Google, conta antiga) vai completar os dados antes de seguir.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));
  const type = searchParams.get("type") as EmailOtpType | null;
  const fail = (erro: string) => {
    if (next.startsWith("/admin")) return NextResponse.redirect(`${origin}/admin/entrar?erro=${erro}`);
    if (type === "recovery" || next.startsWith("/conta/nova-senha")) {
      return NextResponse.redirect(`${origin}/recuperar-senha?erro=${erro}`);
    }
    return NextResponse.redirect(`${origin}/entrar?erro=${erro}&next=${encodeURIComponent(next)}`);
  };

  const supabase = await createClient();
  const tokenHash = searchParams.get("token_hash");
  const code = searchParams.get("code");

  let userId: string | null = null;
  if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) return fail("link");
    userId = data.user?.id ?? null;
  } else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return fail("link");
    userId = data.user?.id ?? null;
  } else {
    return fail(searchParams.get("error") ? "google" : "link");
  }

  const skipProfile = next.startsWith("/admin") || next.startsWith("/conta/nova-senha") || type === "recovery";
  if (userId && !skipProfile && !isProfileComplete(await getProfile(userId))) {
    return NextResponse.redirect(`${origin}/conta/dados?completar=1&next=${encodeURIComponent(next)}`);
  }
  return NextResponse.redirect(`${origin}${next}`);
}
