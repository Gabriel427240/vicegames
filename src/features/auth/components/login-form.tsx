"use client";

import { Loader2, Mail, MailCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { safeNext } from "../safe-next";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent"; email: string }
  | { kind: "error"; message: string };

/** Login sem senha: link mágico no e-mail ou conta Google. */
export function LoginForm({ next }: { next?: string }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [google, setGoogle] = useState(false);

  const callback = () => {
    const url = new URL("/auth/callback", window.location.origin);
    url.searchParams.set("next", safeNext(next));
    return url.toString();
  };

  async function sendLink(form: FormData) {
    const email = String(form.get("email") ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus({ kind: "error", message: "Digite um e-mail válido, como nome@exemplo.com." });
      return;
    }
    setStatus({ kind: "sending" });
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: callback(), shouldCreateUser: true },
    });
    if (error) {
      const tooMany = error.status === 429 || /rate|limit/i.test(error.message);
      setStatus({
        kind: "error",
        message: tooMany
          ? "Muitas tentativas. Espere um minuto e tente de novo."
          : "Não conseguimos enviar o link agora. Tente novamente em instantes.",
      });
      return;
    }
    setStatus({ kind: "sent", email });
  }

  async function withGoogle() {
    setGoogle(true);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback() },
    });
    if (error) {
      setGoogle(false);
      setStatus({
        kind: "error",
        message: "O login com Google não está disponível agora. Use o e-mail.",
      });
    }
  }

  if (status.kind === "sent") {
    return (
      <div role="status" className="flex flex-col items-center gap-3 text-center">
        <MailCheck className="size-12 text-success" aria-hidden="true" />
        <p className="font-display-heavy text-2xl">Confira seu e-mail</p>
        <p className="text-muted">
          Enviamos um link de acesso para{" "}
          <strong className="text-foreground">{status.email}</strong>. Abra o e-mail neste aparelho
          e toque no link para entrar.
        </p>
        <p className="text-sm text-subtle">Não chegou? Veja a caixa de spam ou</p>
        <button
          type="button"
          onClick={() => setStatus({ kind: "idle" })}
          className="min-h-11 font-semibold text-brand underline underline-offset-2"
        >
          use outro e-mail
        </button>
      </div>
    );
  }

  // Google só aparece quando o provedor estiver ativo no Supabase.
  const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1";

  return (
    <div className="flex flex-col gap-5">
      {googleEnabled && (
        <>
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

          <div className="flex items-center gap-3 text-xs text-subtle uppercase" aria-hidden="true">
            <span className="h-px flex-1 bg-border" />
            ou
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      <form action={sendLink} className="flex flex-col gap-3" noValidate>
        <label htmlFor="email" className="text-sm font-semibold">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="nome@exemplo.com"
          aria-invalid={status.kind === "error" || undefined}
          aria-describedby="email-ajuda"
          className="h-12 rounded-md border border-border bg-surface px-4 text-base outline-none placeholder:text-subtle focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/40"
        />
        <p id="email-ajuda" className="text-sm text-subtle">
          Enviamos um link de acesso. Sem senha para lembrar.
        </p>
        {status.kind === "error" && (
          <p role="alert" className="text-sm text-danger">
            {status.message}
          </p>
        )}
        <Button type="submit" size="lg" disabled={status.kind === "sending"} className="w-full">
          {status.kind === "sending" ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Mail aria-hidden="true" />
          )}
          {status.kind === "sending" ? "Enviando…" : "Receber link de acesso"}
        </Button>
      </form>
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
