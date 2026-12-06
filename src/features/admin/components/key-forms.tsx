"use client";

import { Loader2, Upload } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { importKeys, revokeKeys, type ImportResult } from "../key-actions";
import { Field, inputClass } from "../ui";

function Feedback({ state }: { state: ImportResult | null }) {
  if (!state) return null;
  return (
    <p role="status" className={state.ok ? "text-sm text-success" : "text-sm text-danger"}>
      {state.message}
    </p>
  );
}

/** Envia sem o reset automático do React 19: em caso de erro, os campos continuam preenchidos. */
function keepValues(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}

export function ImportKeysForm({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState(importKeys, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} onSubmit={keepValues(action)} className="flex flex-col gap-4">
      <input type="hidden" name="productId" value={productId} />
      <Field
        label="Chaves (uma por linha)"
        htmlFor="codes"
        hint="Espaços são removidos e as letras viram maiúsculas. Duplicadas são ignoradas."
      >
        <textarea
          id="codes"
          name="codes"
          required
          rows={10}
          spellCheck={false}
          autoComplete="off"
          placeholder={"XXXXX-XXXXX-XXXXX\nYYYYY-YYYYY-YYYYY"}
          className="w-full rounded-md border border-border bg-background p-3 font-mono text-sm outline-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/40"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Fornecedor"
          htmlFor="source"
          hint="Distribuidor autorizado de onde as chaves vieram."
        >
          <input
            id="source"
            name="source"
            required
            minLength={2}
            className={inputClass}
            placeholder="Ex.: Distribuidora X"
          />
        </Field>
        <Field label="Lote / nota fiscal (opcional)" htmlFor="batch">
          <input id="batch" name="batch" className={inputClass} placeholder="Ex.: NF 1234" />
        </Field>
      </div>
      <Feedback state={state} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <Upload aria-hidden="true" />
        )}
        Importar chaves
      </Button>
    </form>
  );
}

export function RevokeKeysForm({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState(revokeKeys, null);
  return (
    <form onSubmit={keepValues(action)} className="flex flex-col gap-3">
      <input type="hidden" name="productId" value={productId} />
      <Field
        label="Chaves a revogar (uma por linha)"
        htmlFor="revogar"
        hint="Só chaves ainda disponíveis. Vendidas não mudam."
      >
        <textarea
          id="revogar"
          name="codes"
          rows={4}
          spellCheck={false}
          className="w-full rounded-md border border-border bg-background p-3 font-mono text-sm outline-none focus-visible:border-brand"
        />
      </Field>
      <Feedback state={state} />
      <Button
        type="submit"
        variant="secondary"
        size="sm"
        disabled={pending}
        className="self-start"
        onClick={(e) => {
          if (!window.confirm("Revogar estas chaves? Elas não poderão mais ser vendidas."))
            e.preventDefault();
        }}
      >
        Revogar
      </Button>
    </form>
  );
}
