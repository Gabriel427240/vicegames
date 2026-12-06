"use client";

import { Loader2, QrCode, ShieldCheck } from "lucide-react";
import { startTransition, useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { startEnroll, verifyCode, type EnrollResult } from "../mfa-actions";

/** Campo do código de 6 dígitos + envio. */
function CodeForm({ factorId, label }: { factorId: string; label: string }) {
  const [state, action, pending] = useActionState(verifyCode, null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="factorId" value={factorId} />
      <label htmlFor="code" className="text-sm font-semibold">
        {label}
      </label>
      <input
        id="code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={6}
        required
        autoFocus
        placeholder="000000"
        aria-invalid={state && !state.ok ? true : undefined}
        aria-describedby={state && !state.ok ? "code-erro" : undefined}
        className="h-14 w-full rounded-md border border-border bg-background text-center font-mono text-2xl tracking-[0.5em] outline-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/40"
      />
      {state && !state.ok && (
        <p id="code-erro" role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}
        Confirmar
      </Button>
    </form>
  );
}

/** Acesso normal: o app já está configurado. */
export function VerifyForm({ factorId }: { factorId: string }) {
  return <CodeForm factorId={factorId} label="Código de 6 dígitos do app autenticador" />;
}

/** Primeiro acesso: gera o QR Code, o admin escaneia e confirma com um código. */
export function EnrollForm() {
  const [result, setResult] = useState<EnrollResult | null>(null);
  const [pending, start] = useTransition();

  if (!result?.ok) {
    return (
      <div className="flex flex-col gap-3">
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
          <li>Instale o Google Authenticator ou o Microsoft Authenticator no celular.</li>
          <li>Toque em “Gerar QR Code” e escaneie com o app.</li>
          <li>Digite o código de 6 dígitos que aparecer no app.</li>
        </ol>
        {result && !result.ok && (
          <p role="alert" className="text-sm text-danger">
            {result.message}
          </p>
        )}
        <Button type="button" size="lg" disabled={pending} onClick={() => start(async () => setResult(await startEnroll()))} className="w-full">
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <QrCode aria-hidden="true" />}
          Gerar QR Code
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="mx-auto rounded-lg bg-white p-3">
        {/* QR Code em SVG gerado pelo Supabase (data URL). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={result.qrCode} alt="QR Code para cadastrar o painel no app autenticador" width={192} height={192} />
      </div>
      <details className="text-sm text-muted">
        <summary className="min-h-9 cursor-pointer">Não consegue escanear? Digite a chave no app</summary>
        <p className="mt-2 rounded bg-background p-2 text-center font-mono text-xs break-all text-foreground select-all">{result.secret}</p>
      </details>
      <CodeForm factorId={result.factorId} label="Código que apareceu no app" />
    </div>
  );
}
