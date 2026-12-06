import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignupForm } from "@/features/auth/components/signup-form";
import { safeNext } from "@/features/auth/safe-next";
import { getUser } from "@/features/auth/session";

export const metadata: Metadata = {
  title: "Criar conta",
  robots: { index: false },
};

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function CadastroPage({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const next = safeNext(typeof q.next === "string" ? q.next : undefined);
  if (await getUser()) redirect(next);
  const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1";

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 pt-6 pb-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-display-heavy text-4xl sm:text-5xl">Criar conta</h1>
        <p className="text-muted">
          Preencha uma vez e compre em poucos cliques. Seus pedidos e chaves ficam salvos na sua conta.
          {googleEnabled && (
            <>
              {" "}
              Prefere o Google?{" "}
              <Link href={`/entrar?next=${encodeURIComponent(next)}`} className="font-semibold text-brand underline underline-offset-2">
                Entre por aqui
              </Link>{" "}
              e complete os dados depois.
            </>
          )}
        </p>
      </div>
      <div className="rounded-2xl border border-white/10 bg-surface/85 p-5 sm:p-8">
        <SignupForm next={next} />
      </div>
    </div>
  );
}
