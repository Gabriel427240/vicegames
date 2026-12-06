import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/features/admin/components/admin-login-form";
import { isAdmin } from "@/features/admin/guard";
import { getUser } from "@/features/auth/session";

export const metadata = { title: "Entrar no painel" };
export const dynamic = "force-dynamic";

type Search = Promise<Record<string, string | string[] | undefined>>;

/** Entrada própria do painel, separada do login da loja. */
export default async function AdminEntrar({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const user = await getUser();
  const admin = user ? await isAdmin(user.id) : false;
  if (admin) redirect("/admin");

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="font-display-heavy text-3xl">
            VICE <span className="text-brand">ADMIN</span>
          </p>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <ShieldCheck className="size-4 text-success" aria-hidden="true" />
            Acesso restrito à equipe da loja
          </p>
        </div>

        {user && (
          <div role="alert" className="flex flex-col gap-2 rounded-md border border-brand/40 bg-brand/10 p-3 text-sm">
            <p>
              Você está conectado como <strong className="break-all">{user.email}</strong>, que não tem acesso ao painel.
              Entre com o e-mail de administrador abaixo.
            </p>
            <form action="/auth/sair?next=/admin/entrar" method="post">
              <button type="submit" className="min-h-9 font-semibold text-brand underline underline-offset-2">
                Sair desta conta
              </button>
            </form>
          </div>
        )}
        {q.erro && (
          <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
            O link expirou ou já foi usado. Peça outro.
          </p>
        )}

        <AdminLoginForm />

        <Link href="/" className="text-center text-xs text-subtle hover:text-foreground">
          ← Voltar para a loja
        </Link>
      </div>
    </main>
  );
}
