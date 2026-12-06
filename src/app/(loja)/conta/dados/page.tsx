import type { Metadata } from "next";
import Link from "next/link";
import { ProfileForm } from "@/features/auth/components/profile-form";
import { getProfile } from "@/features/auth/profile";
import { safeNext } from "@/features/auth/safe-next";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = {
  title: "Meus dados",
  robots: { index: false },
};

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function MeusDadosPage({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const user = await requireUser("/conta/dados");
  const p = await getProfile(user.id);
  const completing = Boolean(q.completar);
  const next = typeof q.next === "string" ? safeNext(q.next) : completing ? "/conta" : undefined;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 pt-6 pb-10">
      {!completing && (
        <Link href="/conta" className="text-sm text-muted hover:text-foreground">
          ← Minha conta
        </Link>
      )}
      <div className="flex flex-col gap-2">
        <h1 className="font-display-heavy text-4xl sm:text-5xl">{completing ? "Complete seu cadastro" : "Meus dados"}</h1>
        <p className="text-muted">
          {completing
            ? "Falta pouco: precisamos destes dados para emitir o pagamento e cuidar dos seus pedidos."
            : "Seus dados pessoais e endereço."}{" "}
          E-mail: <strong className="text-foreground">{user.email}</strong>
        </p>
      </div>
      <div className="rounded-2xl border border-white/10 bg-surface/85 p-5 sm:p-8">
        <ProfileForm
          cpfLocked={Boolean(p?.cpf)}
          next={next}
          defaults={{
            fullName: p?.full_name ?? String(user.user_metadata?.full_name ?? user.user_metadata?.name ?? ""),
            cpf: p?.cpf ?? "",
            birthDate: p?.birth_date ?? "",
            phone: p?.phone ?? "",
            cep: p?.cep ?? "",
            street: p?.street ?? "",
            number: p?.number ?? "",
            complement: p?.complement ?? "",
            district: p?.district ?? "",
            city: p?.city ?? "",
            state: p?.state ?? "",
          }}
        />
      </div>
    </div>
  );
}
