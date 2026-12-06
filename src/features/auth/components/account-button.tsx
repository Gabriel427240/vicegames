"use client";

import { CircleUserRound, LogIn } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";

/**
 * Atalho de conta no cabeçalho. Lê a sessão no navegador para as páginas
 * do catálogo continuarem estáticas (cache), sem ler cookies no servidor.
 */
export function AccountButton({ className }: { className?: string }) {
  const [logged, setLogged] = useState(false);

  useEffect(() => {
    let supabase: ReturnType<typeof createClient>;
    try {
      supabase = createClient();
    } catch {
      return; // Supabase não configurado (CI).
    }
    void supabase.auth.getSession().then(({ data }) => setLogged(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setLogged(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);

  const Icon = logged ? CircleUserRound : LogIn;
  return (
    <Link
      href={logged ? "/conta" : "/entrar"}
      aria-label={logged ? "Minha conta" : "Entrar"}
      className={cn(
        "grid size-11 place-items-center rounded-full border border-white/15 transition-colors hover:border-white/40",
        className,
      )}
    >
      <Icon className="size-5" aria-hidden="true" />
    </Link>
  );
}
