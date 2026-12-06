"use client";

import { Loader2, Plus, Save } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { saveProduct } from "../catalog-actions";
import { inputClass } from "../ui";

/** Envia sem o reset automático do React 19: em caso de erro, os campos continuam preenchidos. */
function keepValues(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}

export type ProductRow = {
  id?: string;
  platformId: number | "";
  type: "key" | "gift_card" | "subscription";
  region: string;
  edition: string;
  price: string;
  oldPrice: string;
  active: boolean;
  preorder: boolean;
  stock?: number;
};

const TYPES = [
  { value: "key", label: "Chave" },
  { value: "gift_card", label: "Gift card" },
  { value: "subscription", label: "Assinatura" },
];

/** Uma linha editável de produto (jogo numa plataforma). */
export function ProductForm({
  gameId,
  product,
  platforms,
}: {
  gameId: string;
  product: ProductRow;
  platforms: { id: number; name: string }[];
}) {
  const [state, action, pending] = useActionState(saveProduct, null);
  const isNew = !product.id;
  const uid = product.id ?? "novo";
  const formRef = useRef<HTMLFormElement>(null);
  // Produto novo criado: limpa os campos para o próximo, mantendo a mensagem de sucesso.
  useEffect(() => {
    if (isNew && state?.ok) formRef.current?.reset();
  }, [isNew, state]);
  return (
    <form ref={formRef} onSubmit={keepValues(action)} className="flex flex-col gap-3 rounded-lg border border-border p-4">
      <input type="hidden" name="gameId" value={gameId} />
      {product.id && <input type="hidden" name="id" value={product.id} />}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <label className="flex flex-col gap-1 text-xs text-muted lg:col-span-2">
          Plataforma
          <select name="platformId" required defaultValue={product.platformId} className={inputClass}>
            <option value="" disabled>
              Escolha…
            </option>
            {platforms.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Tipo
          <select name="type" defaultValue={product.type} className={inputClass}>
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Preço (R$)
          <input name="price" required inputMode="decimal" defaultValue={product.price} placeholder="199,90" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Preço &quot;de&quot; (R$)
          <input name="oldPrice" inputMode="decimal" defaultValue={product.oldPrice} placeholder="opcional" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Região
          <input name="region" defaultValue={product.region} className={inputClass} />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-xs text-muted">
          Edição (opcional)
          <input name="edition" defaultValue={product.edition} placeholder="Ex.: Edição Deluxe, 12 meses" className={inputClass} />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={product.active} className="size-4 accent-[var(--color-brand)]" id={`ativo-${uid}`} />
          Ativo na loja
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="preorder" defaultChecked={product.preorder} className="size-4 accent-[var(--color-brand)]" id={`pre-${uid}`} />
          Pré-venda
        </label>
        {product.stock !== undefined && (
          <span className={product.stock === 0 ? "text-sm font-semibold text-danger" : "text-sm text-muted"}>
            {product.stock} chave(s) disponível(is)
          </span>
        )}
        <Button type="submit" size="sm" variant={isNew ? "primary" : "secondary"} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : isNew ? <Plus aria-hidden="true" /> : <Save aria-hidden="true" />}
          {isNew ? "Adicionar" : "Salvar"}
        </Button>
      </div>
      {state && (
        <p role="status" className={state.ok ? "text-sm text-success" : "text-sm text-danger"}>
          {state.message}
        </p>
      )}
    </form>
  );
}
