"use client";

import { Loader2, Zap } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/utils/money";
import { createFlashSale } from "../flash-actions";
import { Field, inputClass } from "../ui";

export type FlashProductOption = { id: string; label: string; priceCents: number };

/** Atalhos de duração a partir do início (ou de agora). */
const DURATIONS = [
  { label: "6 h", hours: 6 },
  { label: "24 h", hours: 24 },
  { label: "48 h", hours: 48 },
  { label: "7 dias", hours: 24 * 7 },
];

/** Date → valor do datetime-local no horário de Brasília (UTC−3). */
function toInput(d: Date): string {
  return new Date(d.getTime() - 3 * 3600_000).toISOString().slice(0, 16);
}

export function FlashForm({ products }: { products: FlashProductOption[] }) {
  const [state, action, pending] = useActionState(createFlashSale, null);
  const [productId, setProductId] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const product = products.find((p) => p.id === productId);

  // Oferta criada: limpa o formulário para a próxima.
  useEffect(() => {
    if (!state?.ok) return;
    formRef.current?.reset();
    setProductId("");
    setStartsAt("");
    setEndsAt("");
  }, [state]);

  function setDuration(hours: number) {
    const start = startsAt ? new Date(`${startsAt}:00-03:00`) : new Date();
    setEndsAt(toInput(new Date(start.getTime() + hours * 3600_000)));
  }

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="flex flex-col gap-4"
    >
      <Field label="Produto" htmlFor="productId" hint={product ? `Preço atual: ${formatBRL(product.priceCents)}` : undefined}>
        <select id="productId" name="productId" required value={productId} onChange={(e) => setProductId(e.target.value)} className={inputClass}>
          <option value="" disabled>
            Escolha o jogo e a plataforma…
          </option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label} — {formatBRL(p.priceCents)}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Preço da oferta (R$)" htmlFor="price">
          <input id="price" name="price" required inputMode="decimal" placeholder="99,90" className={inputClass} />
        </Field>
        <Field label="Começa em" htmlFor="startsAt" hint="Horário de Brasília. Vazio = agora.">
          <input
            id="startsAt"
            name="startsAt"
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Termina em" htmlFor="endsAt">
          <input
            id="endsAt"
            name="endsAt"
            type="datetime-local"
            required
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">Duração:</span>
        {DURATIONS.map((d) => (
          <button
            key={d.label}
            type="button"
            onClick={() => setDuration(d.hours)}
            className="min-h-9 rounded-full border border-border px-3 hover:border-brand hover:text-brand"
          >
            {d.label}
          </button>
        ))}
      </div>
      {state && (
        <p role="status" className={state.ok ? "text-sm text-success" : "text-sm text-danger"}>
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Zap aria-hidden="true" />}
        Criar oferta
      </Button>
    </form>
  );
}
