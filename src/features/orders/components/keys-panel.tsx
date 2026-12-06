"use client";

import { Check, Copy, Eye, KeyRound, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { revealKeys } from "@/features/checkout/actions";

type Item = { id: string; title: string; platformName: string };

/** Chaves entregues: só aparecem quando o dono pede (cada revelação fica registrada). */
export function KeysPanel({ orderId, items }: { orderId: string; items: Item[] }) {
  const [codes, setCodes] = useState<Record<string, string> | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function reveal() {
    startTransition(async () => {
      const res = await revealKeys(orderId);
      if (!res) {
        setFailed(true);
        return;
      }
      setCodes(Object.fromEntries(res.map((r) => [r.itemId, r.code])));
    });
  }

  async function copy(id: string, code: string) {
    await navigator.clipboard.writeText(code);
    setCopied(id);
    setTimeout(() => setCopied(null), 2500);
  }

  return (
    <section aria-labelledby="chaves" className="flex flex-col gap-4 rounded-2xl border border-success/40 bg-surface/85 p-5 sm:p-6">
      <h2 id="chaves" className="flex items-center gap-2 font-display-heavy text-3xl">
        <KeyRound className="size-7 text-success" aria-hidden="true" />
        Suas chaves
      </h2>
      {!codes ? (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm text-muted">
            Por segurança, as chaves ficam ocultas. Revele só quando for ativar.
          </p>
          <Button type="button" size="lg" onClick={reveal} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Eye aria-hidden="true" />}
            Mostrar chaves
          </Button>
          {failed && (
            <p role="alert" className="text-sm text-danger">
              Não conseguimos mostrar as chaves agora. Atualize a página.
            </p>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => {
            const code = codes[item.id];
            if (!code) return null;
            return (
              <li key={item.id} className="flex flex-col gap-2 rounded-xl border border-border p-4">
                <p className="text-sm">
                  <span className="font-semibold">{item.title}</span>
                  <span className="text-muted"> • {item.platformName}</span>
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <code className="flex h-12 flex-1 items-center rounded-md bg-background px-4 font-mono text-lg tracking-wider select-all">
                    {code}
                  </code>
                  <Button type="button" variant="secondary" onClick={() => copy(item.id, code)}>
                    {copied === item.id ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                    {copied === item.id ? "Copiada" : "Copiar"}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
