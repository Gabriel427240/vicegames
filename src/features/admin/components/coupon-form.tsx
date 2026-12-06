"use client";

import { Loader2, Save } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { saveCoupon } from "../coupon-actions";
import { Field, inputClass } from "../ui";

/** Envia sem o reset automático do React 19: em caso de erro, os campos continuam preenchidos. */
function keepValues(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}

export type CouponFormData = {
  id?: string;
  code: string;
  type: "percent" | "fixed";
  value: string;
  minSubtotal: string;
  validFrom: string;
  validUntil: string;
  usageLimit: string;
  active: boolean;
};

export function CouponForm({ coupon, notice }: { coupon: CouponFormData; notice?: string }) {
  const [state, action, pending] = useActionState(saveCoupon, null);
  const [type, setType] = useState(coupon.type);
  const message = state ?? (notice ? { ok: true, message: notice } : null);
  return (
    <form onSubmit={keepValues(action)} className="flex flex-col gap-4">
      {coupon.id && <input type="hidden" name="id" value={coupon.id} />}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Código" htmlFor="code" hint="O cliente digita isto. Maiúsculas, sem espaços.">
          <input
            id="code"
            name="code"
            required
            maxLength={40}
            defaultValue={coupon.code}
            placeholder="EX.: NATAL10"
            autoComplete="off"
            spellCheck={false}
            className={`${inputClass} uppercase placeholder:normal-case`}
          />
        </Field>
        <Field label="Tipo" htmlFor="type">
          <select id="type" name="type" value={type} onChange={(e) => setType(e.target.value as "percent" | "fixed")} className={inputClass}>
            <option value="percent">Percentual (%)</option>
            <option value="fixed">Valor fixo (R$)</option>
          </select>
        </Field>
        <Field label={type === "percent" ? "Desconto (%)" : "Desconto (R$)"} htmlFor="value">
          <input
            id="value"
            name="value"
            required
            inputMode="decimal"
            defaultValue={coupon.value}
            placeholder={type === "percent" ? "10" : "20,00"}
            className={inputClass}
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Compra mínima (R$)" htmlFor="minSubtotal" hint="Vazio = sem mínimo.">
          <input id="minSubtotal" name="minSubtotal" inputMode="decimal" defaultValue={coupon.minSubtotal} placeholder="opcional" className={inputClass} />
        </Field>
        <Field label="Limite de usos" htmlFor="usageLimit" hint="Vazio = ilimitado.">
          <input id="usageLimit" name="usageLimit" inputMode="numeric" defaultValue={coupon.usageLimit} placeholder="opcional" className={inputClass} />
        </Field>
        <Field label="Começa em" htmlFor="validFrom" hint="Horário de Brasília. Vazio = já vale.">
          <input id="validFrom" name="validFrom" type="datetime-local" defaultValue={coupon.validFrom} className={inputClass} />
        </Field>
        <Field label="Termina em" htmlFor="validUntil" hint="Vazio = sem prazo.">
          <input id="validUntil" name="validUntil" type="datetime-local" defaultValue={coupon.validUntil} className={inputClass} />
        </Field>
      </div>
      <label className="flex min-h-11 items-center gap-2 self-start text-sm">
        <input type="checkbox" name="active" defaultChecked={coupon.active} className="size-4 accent-[var(--color-brand)]" />
        Ativo (o cliente já pode usar)
      </label>
      {message && (
        <p role="status" className={message.ok ? "text-sm text-success" : "text-sm text-danger"}>
          {message.message}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
        {coupon.id ? "Salvar cupom" : "Criar cupom"}
      </Button>
    </form>
  );
}
