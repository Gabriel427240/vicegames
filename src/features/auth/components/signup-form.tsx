"use client";

import { Loader2, MailCheck, UserPlus } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { signUpAction } from "../actions";
import { Field, PasswordField, ProfileFields } from "./fields";
import { keepValues } from "./submit";

export function SignupForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signUpAction, null);
  const errors = state?.errors ?? {};

  if (state?.ok) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
        <MailCheck className="size-14 text-success" aria-hidden="true" />
        <h2 className="font-display-heavy text-3xl">Confirme seu e-mail</h2>
        <p className="max-w-md text-muted">
          Enviamos um link de confirmação para <strong className="text-foreground">{state.message}</strong>. Clique nele
          uma vez para ativar a conta. Depois, é só entrar com e-mail e senha.
        </p>
        <p className="text-sm text-subtle">Não chegou em alguns minutos? Veja a caixa de spam.</p>
        <Button asChild variant="secondary">
          <Link href={`/entrar?next=${encodeURIComponent(next)}`}>Ir para o login</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={keepValues(action)} noValidate className="flex flex-col gap-8">
      <ProfileFields errors={errors} />

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-display-heavy text-xl">Acesso</legend>
        <Field
          name="email"
          label="E-mail"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="nome@exemplo.com"
          error={errors.email}
          hint="Você vai confirmar este e-mail. É para ele que enviamos os avisos dos pedidos."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordField name="password" label="Senha" autoComplete="new-password" rules error={errors.password} />
          <PasswordField name="confirmPassword" label="Repita a senha" autoComplete="new-password" error={errors.confirmPassword} />
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label className="flex items-start gap-3 text-sm text-muted">
          <input
            type="checkbox"
            name="acceptedTerms"
            required
            aria-invalid={errors.acceptedTerms ? true : undefined}
            className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand)]"
          />
          <span>
            Li e aceito os termos de uso e a política de privacidade. Meus dados são usados só para os pedidos, o
            pagamento e o suporte (LGPD).
          </span>
        </label>
        {errors.acceptedTerms && <p className="text-sm text-danger">{errors.acceptedTerms}</p>}
      </div>

      {state?.message && !state.ok && (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {state.message}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto sm:self-start">
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <UserPlus aria-hidden="true" />}
          {pending ? "Criando conta…" : "Criar conta"}
        </Button>
        <p className="text-sm text-muted">
          Já tem conta?{" "}
          <Link href={`/entrar?next=${encodeURIComponent(next)}`} className="font-semibold text-brand underline underline-offset-2">
            Entrar
          </Link>
        </p>
      </div>
    </form>
  );
}
