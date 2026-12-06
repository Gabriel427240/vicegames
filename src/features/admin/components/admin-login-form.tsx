"use client";

import { Loader2, Mail, MailCheck } from "lucide-react";
import { startTransition, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { sendAdminLink } from "../login-action";
import { inputClass } from "../ui";

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(sendAdminLink, null);

  if (state?.ok) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 text-center">
        <MailCheck className="size-10 text-success" aria-hidden="true" />
        <p className="text-sm text-muted">{state.message}</p>
        <a href="/admin/entrar" className="min-h-11 text-sm font-semibold text-brand underline underline-offset-2">
          Usar outro e-mail
        </a>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="flex flex-col gap-3"
      noValidate
    >
      <label htmlFor="email" className="text-sm font-semibold">
        E-mail de administrador
      </label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        autoFocus
        placeholder="voce@exemplo.com"
        aria-invalid={state && !state.ok ? true : undefined}
        aria-describedby={state && !state.ok ? "erro-admin" : undefined}
        className={inputClass}
      />
      {state && !state.ok && (
        <p id="erro-admin" role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Mail aria-hidden="true" />}
        Enviar link de acesso
      </Button>
    </form>
  );
}
