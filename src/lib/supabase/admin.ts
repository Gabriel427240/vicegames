import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabasePublicEnv, supabaseServiceRoleKey } from "@/lib/env";

/**
 * Cliente com service role: IGNORA o RLS. Só no servidor, para tarefas administrativas
 * (webhook de pagamento, Storage, gestão de usuários). Nunca exponha ao navegador.
 */
export function createAdminClient() {
  return createClient(supabasePublicEnv().NEXT_PUBLIC_SUPABASE_URL, supabaseServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
