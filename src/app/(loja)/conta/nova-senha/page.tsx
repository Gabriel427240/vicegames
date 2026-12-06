import type { Metadata } from "next";
import { NewPasswordForm } from "@/features/auth/components/password-forms";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = {
  title: "Nova senha",
  robots: { index: false },
};

export default async function NovaSenhaPage() {
  const user = await requireUser("/conta/nova-senha");
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-display-heavy text-4xl">Nova senha</h1>
        <p className="text-muted">
          Conta: <strong className="text-foreground">{user.email}</strong>
        </p>
      </div>
      <div className="rounded-2xl border border-white/10 bg-surface/85 p-6">
        <NewPasswordForm />
      </div>
    </div>
  );
}
