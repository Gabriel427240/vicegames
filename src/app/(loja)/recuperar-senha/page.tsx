import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/features/auth/components/password-forms";

export const metadata: Metadata = {
  title: "Recuperar senha",
  robots: { index: false },
};

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function RecuperarSenhaPage({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-display-heavy text-4xl">Esqueci minha senha</h1>
        <p className="text-muted">Digite o e-mail da sua conta. Enviamos um link para você criar uma nova senha.</p>
      </div>
      {q.erro && (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          O link expirou ou já foi usado. Peça outro abaixo.
        </p>
      )}
      <div className="rounded-2xl border border-white/10 bg-surface/85 p-6">
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
