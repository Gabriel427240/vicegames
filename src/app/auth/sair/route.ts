import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/features/auth/safe-next";
import { createClient } from "@/lib/supabase/server";

/** Sair da conta (POST, para um link ou pré-carregamento não deslogar ninguém). */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const next = safeNext(request.nextUrl.searchParams.get("next"), "/");
  return NextResponse.redirect(new URL(next, request.nextUrl.origin), { status: 303 });
}
