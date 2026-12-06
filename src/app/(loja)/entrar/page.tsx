import { KeyRound, ShieldCheck, Zap } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/components/login-form";
import { safeNext } from "@/features/auth/safe-next";
import { getUser } from "@/features/auth/session";

export const metadata: Metadata = {
  title: "Entrar",
  robots: { index: false },
};

type Search = Promise<Record<string, string | string[] | undefined>>;

const ERROS: Record<string, string> = {
  link: "O link expirou ou já foi usado. Entre com e-mail e senha ou peça outro link.",
  google: "Não deu para entrar com o Google. Tente de novo ou use e-mail e senha.",
};

export default async function EntrarPage({ searchParams }: { searchParams: Search }) {
  const query = await searchParams;
  const next = safeNext(typeof query.next === "string" ? query.next : undefined);
  if (await getUser()) redirect(next);
  const erro = typeof query.erro === "string" ? ERROS[query.erro] : undefined;

  return (
    <div className="mx-auto grid max-w-4xl items-center gap-10 py-10 md:grid-cols-2">
      <div className="flex flex-col gap-4">
        <h1 className="font-display-heavy text-4xl sm:text-5xl">
          {next === "/checkout" ? "Entre para finalizar" : "Entrar"}
        </h1>
        <p className="text-muted">
          Sua conta guarda seus pedidos e as chaves compradas, para você ver quando quiser.
        </p>
        <ul className="flex flex-col gap-3 text-sm">
          <li className="flex items-center gap-3">
            <Zap className="size-5 text-brand" aria-hidden="true" />
            Entre com e-mail e senha ou com o Google
          </li>
          <li className="flex items-center gap-3">
            <KeyRound className="size-5 text-brand" aria-hidden="true" />
            Chaves sempre disponíveis em “Meus pedidos”
          </li>
          <li className="flex items-center gap-3">
            <ShieldCheck className="size-5 text-brand" aria-hidden="true" />
            Seus dados protegidos (LGPD)
          </li>
        </ul>
      </div>
      <div className="rounded-2xl border border-white/10 bg-surface/85 p-6 sm:p-8">
        {erro && (
          <p role="alert" className="mb-5 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
            {erro}
          </p>
        )}
        <LoginForm next={next} />
      </div>
    </div>
  );
}
