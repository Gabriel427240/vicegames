"use client";

import { Loader2, LogIn } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { resendConfirmation, signInAction } from "../actions";
import { safeNext } from "../safe-next";
import { Field, PasswordField } from "./fields";
import { keepValues } from "./submit";

/** Login do cliente: e-mail e senha, ou conta Google. */
export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signInAction, null);
  const [google, setGoogle] = useState(false);
  const [googleError, setGoogleError] = useState(false);
  const [resent, setResent] = useState<string | null>(null);
  const [resending, startResend] = useTransition();
  const target = safeNext(next);

  async function withGoogle() {
    setGoogle(true);
    const url = new URL("/auth/callback", window.location.origin);
    url.searchParams.set("next", target);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: url.toString() },
    });
    if (error) {
      setGoogle(false);
      setGoogleError(true);
    }
  }

  // Google só aparece quando o provedor estiver ativo no Supabase.
  const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1";

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={keepValues(action)} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="next" value={target} />
        <Field name="email" label="E-mail" type="email" inputMode="email" autoComplete="email" required placeholder="nome@exemplo.com" />
        <PasswordField name="password" label="Senha" autoComplete="current-password" />
        <Link href="/recuperar-senha" className="-mt-2 self-end text-sm text-muted underline underline-offset-2 hover:text-foreground">
          Esqueci minha senha
        </Link>

        {state && !state.ok && (
          <div role="alert" className="flex flex-col items-start gap-2 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
            <p>{state.message}</p>
            {state.unconfirmed && (
              <button
                type="button"
                disabled={resending}
                onClick={() =>
                  startResend(async () => setResent((await resendConfirmation(state.unconfirmed!)).message))
                }
                className="min-h-9 font-semibold underline underline-offset-2"
              >
                {resending ? "Enviando…" : "Reenviar e-mail de confirmação"}
              </button>
            )}
          </div>
        )}
        {resent && (
          <p role="status" className="text-sm text-success">
            {resent}
          </p>
        )}

        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <LogIn aria-hidden="true" />}
          {pending ? "Entrando…" : "Entrar"}
        </Button>
      </form>

      {googleEnabled && (
        <>
          <div className="flex items-center gap-3 text-xs text-subtle uppercase" aria-hidden="true">
            <span className="h-px flex-1 bg-border" />
            ou
            <span className="h-px flex-1 bg-border" />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            onClick={withGoogle}
            disabled={google}
            className="w-full normal-case not-italic"
          >
            {google ? <Loader2 className="animate-spin" aria-hidden="true" /> : <GoogleIcon />}
            Continuar com Google
          </Button>
          {googleError && (
            <p role="alert" className="text-sm text-danger">
              O login com Google não está disponível agora. Use e-mail e senha.
            </p>
          )}
        </>
      )}

      <p className="border-t border-border pt-5 text-center text-sm text-muted">
        Ainda não tem conta?{" "}
        <Link href={`/cadastro?next=${encodeURIComponent(target)}`} className="font-semibold text-brand underline underline-offset-2">
          Criar conta
        </Link>
      </p>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.6 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.3 7.4l3.2 2.4C7.4 7.6 9.5 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 8.2 2.2 4.9 4.3 3.3 7.4z"
        opacity=".9"
      />
      <path
        fill="#FBBC05"
        d="M12 21.8c2.5 0 4.7-.8 6.3-2.3l-2.9-2.4c-.8.6-1.9 1-3.4 1-3.9 0-5.3-2.6-5.5-3.8l-3.2 2.5c1.6 3.1 4.9 5 8.7 5z"
        opacity=".9"
      />
      <path
        fill="#4285F4"
        d="M21.4 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.2-1 2.2-2.1 2.9l2.9 2.4c1.7-1.6 3.1-4 3.1-7.6z"
      />
    </svg>
  );
}
