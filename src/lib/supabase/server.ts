import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabasePublicEnv } from "@/lib/env";

/**
 * Cliente do servidor com a sessão do usuário (chave anon + cookies, sujeito a RLS).
 * Use em Server Components, Server Actions e Route Handlers.
 */
export async function createClient() {
  const env = supabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Chamado de um Server Component: não dá para gravar cookie aqui.
          // O middleware renova a sessão, então pode ignorar.
        }
      },
    },
  });
}
