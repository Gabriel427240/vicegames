"use client";

import { KeyRound, Loader2, MailCheck, Send } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { requestPasswordReset, updatePasswordAction } from "../actions";
import { Field, PasswordField } from "./fields";
import { keepValues } from "./submit";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  if (state?.ok) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 text-center">
        <MailCheck className="size-12 text-success" aria-hidden="true" />
        <p className="text-muted">
          Se <strong className="text-foreground">{state.message}</strong> tiver cadastro, você vai receber um link para criar uma
          nova senha. Ele vale por 1 hora.
        </p>
        <Link href="/entrar" className="min-h-11 font-semibold text-brand underline underline-offset-2">
          Voltar para o login
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={keepValues(action)} noValidate className="flex flex-col gap-4">
      <Field name="email" label="E-mail da conta" type="email" inputMode="email" autoComplete="email" required error={state?.errors?.email} />
      {state?.message && (
        <p role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
        Enviar link
      </Button>
      <Link href="/entrar" className="text-center text-sm text-muted hover:text-foreground">
        Lembrei a senha
      </Link>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action, pending] = useActionState(updatePasswordAction, null);
  if (state?.ok) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 text-center">
        <KeyRound className="size-12 text-success" aria-hidden="true" />
        <p className="font-display-heavy text-2xl">Senha atualizada</p>
        <p className="text-muted">Use a nova senha nos próximos acessos.</p>
        <Button asChild>
          <Link href="/conta">Ir para minha conta</Link>
        </Button>
      </div>
    );
  }
  return (
    <form onSubmit={keepValues(action)} noValidate className="flex flex-col gap-4">
      <PasswordField name="password" label="Nova senha" autoComplete="new-password" rules error={state?.errors?.password} />
      <PasswordField name="confirmPassword" label="Repita a nova senha" autoComplete="new-password" error={state?.errors?.confirmPassword} />
      {state?.message && (
        <p role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <KeyRound aria-hidden="true" />}
        Salvar nova senha
      </Button>
    </form>
  );
}
