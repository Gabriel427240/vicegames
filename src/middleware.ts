import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Ignora arquivos estáticos, imagens, o webhook e a busca (que não usam sessão).
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|logo/|api/webhooks/|api/busca|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|glb|ktx2)$).*)",
  ],
};
