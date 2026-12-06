import { Smartphone } from "lucide-react";
import { redirect } from "next/navigation";
import { EnrollForm, VerifyForm } from "@/features/admin/components/mfa-forms";
import { hasSecondFactor, isAdmin } from "@/features/admin/guard";
import { getUser } from "@/features/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Verificação em duas etapas" };
export const dynamic = "force-dynamic";

/** Segundo fator do painel: código do app autenticador (e cadastro dele no primeiro acesso). */
export default async function AdminVerificar() {
  const user = await getUser();
  if (!user) redirect("/admin/entrar");
  if (!(await isAdmin(user.id))) redirect("/admin/entrar?sem-acesso=1");
  if (await hasSecondFactor()) redirect("/admin");

  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.listFactors();
  const factor = data?.totp.find((f) => f.status === "verified");

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="font-display-heavy text-3xl">
            VICE <span className="text-brand">ADMIN</span>
          </p>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <Smartphone className="size-4 text-brand" aria-hidden="true" />
            {factor ? "Verificação em duas etapas" : "Configure a verificação em duas etapas"}
          </p>
          <p className="text-xs text-subtle break-all">{user.email}</p>
        </div>

        {factor ? <VerifyForm factorId={factor.id} /> : <EnrollForm />}

        <form action="/auth/sair?next=/admin/entrar" method="post" className="text-center">
          <button type="submit" className="min-h-9 text-xs text-subtle hover:text-foreground">
            Sair
          </button>
        </form>
      </div>
    </main>
  );
}
