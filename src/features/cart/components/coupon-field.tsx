"use client";

import { Loader2, TicketPercent, X } from "lucide-react";
import { useState } from "react";
import { formatBRL } from "@/lib/utils/money";
import { normalizeCouponCode } from "../coupon";
import type { Quote } from "../types";

/**
 * Campo de cupom do resumo. Só guarda o código: quem valida e calcula o desconto é o servidor.
 * `error` é a mensagem do último código recusado (o código já foi tirado do carrinho).
 */
export function CouponField({
  applied,
  error,
  busy,
  onApply,
  onRemove,
}: {
  applied: Quote["coupon"];
  error: string | null;
  busy: boolean;
  onApply: (code: string) => void;
  onRemove: () => void;
}) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(Boolean(error));

  if (applied) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-sm">
        <span className="flex min-w-0 items-center gap-2 text-success">
          <TicketPercent className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">
            Cupom <strong className="font-semibold">{applied.code}</strong>: − {formatBRL(applied.discountCents)}
          </span>
        </span>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remover o cupom ${applied.code}`}
          className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-white/10 hover:text-foreground"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-muted hover:text-foreground"
      >
        <TicketPercent className="size-4" aria-hidden="true" />
        Tenho um cupom
      </button>
    );
  }

  const code = normalizeCouponCode(text);
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="cupom" className="text-sm font-semibold">
        Cupom de desconto
      </label>
      <div className="flex gap-2">
        <input
          id="cupom"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (code) onApply(code);
            }
          }}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={40}
          placeholder="Digite o código"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "cupom-erro" : undefined}
          className="h-11 min-w-0 flex-1 rounded-md border border-border bg-background px-3 text-sm uppercase outline-none placeholder:normal-case placeholder:text-subtle focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/40"
        />
        <button
          type="button"
          onClick={() => code && onApply(code)}
          disabled={!code || busy}
          className="inline-flex h-11 items-center gap-2 rounded-md border border-border px-4 text-sm font-semibold hover:border-muted disabled:opacity-50"
        >
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          Aplicar
        </button>
      </div>
      {error && (
        <p id="cupom-erro" role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
