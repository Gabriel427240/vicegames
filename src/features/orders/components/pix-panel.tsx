"use client";

import { Check, Copy, Loader2, TimerReset } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { simulateApproval } from "@/features/checkout/actions";

/** Pix pendente: QR Code, copia e cola, contagem e atualização automática do status. */
export function PixPanel({
  orderId,
  qrCode,
  qrCodeBase64,
  expiresAt,
  method,
  simulate,
}: {
  orderId: string;
  qrCode: string | null;
  qrCodeBase64: string | null;
  expiresAt: string | null;
  method: "pix" | "card";
  simulate: boolean;
}) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [simulating, startSimulating] = useTransition();

  // Consulta o status a cada 4 s (o webhook confirma no servidor).
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 4000);
    return () => clearInterval(id);
  }, [router]);

  useEffect(() => {
    if (!expiresAt) return;
    const end = new Date(expiresAt).getTime();
    const tick = () => setLeft(Math.max(0, Math.floor((end - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  async function copy() {
    if (!qrCode) return;
    await navigator.clipboard.writeText(qrCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const mmss = left === null ? "" : `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;

  return (
    <section aria-labelledby="pagar" className="flex flex-col items-center gap-5 rounded-2xl border border-brand/40 bg-surface/85 p-6 text-center">
      <h2 id="pagar" className="font-display-heavy text-3xl">
        {method === "pix" ? "Pague com Pix" : "Aguardando o cartão"}
      </h2>

      {method === "pix" && (
        <>
          <ol className="flex flex-col gap-1 text-sm text-muted">
            <li>1. Abra o app do seu banco e escolha Pix</li>
            <li>2. Escaneie o QR Code ou cole o código</li>
            <li>3. A chave aparece aqui assim que o pagamento cair</li>
          </ol>
          <div className="grid size-56 place-items-center rounded-xl bg-white p-3">
            {qrCodeBase64 ? (
              <Image
                src={`data:image/png;base64,${qrCodeBase64}`}
                alt="QR Code do Pix"
                width={200}
                height={200}
                unoptimized
              />
            ) : (
              <p className="px-4 text-sm text-neutral-600">QR Code indisponível. Use o “copia e cola” abaixo.</p>
            )}
          </div>
          {qrCode && (
            <div className="flex w-full max-w-md flex-col gap-2">
              <label htmlFor="pix-codigo" className="text-sm font-semibold">
                Pix copia e cola
              </label>
              <input
                id="pix-codigo"
                readOnly
                value={qrCode}
                onFocus={(e) => e.currentTarget.select()}
                className="h-12 w-full truncate rounded-md border border-border bg-background px-3 font-mono text-xs"
              />
              <Button type="button" size="lg" onClick={copy} className="w-full">
                {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                {copied ? "Código copiado!" : "Copiar código Pix"}
              </Button>
              <span role="status" className="sr-only">
                {copied ? "Código Pix copiado" : ""}
              </span>
            </div>
          )}
        </>
      )}

      {left !== null && (
        <p className="flex items-center gap-2 text-sm text-muted">
          <TimerReset className="size-4" aria-hidden="true" />
          {left > 0 ? (
            <>
              Expira em <strong className="text-foreground tabular-nums">{mmss}</strong>
            </>
          ) : (
            "Pagamento expirado. Faça um novo pedido."
          )}
        </p>
      )}
      <p className="flex items-center gap-2 text-sm text-subtle">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        Aguardando confirmação do pagamento…
      </p>

      {simulate && (
        <div className="flex w-full max-w-md flex-col gap-2 rounded-xl border border-dashed border-info/60 p-4">
          <p className="text-xs text-info">Ambiente de desenvolvimento: nenhum dinheiro é cobrado.</p>
          <Button
            type="button"
            variant="secondary"
            disabled={simulating}
            onClick={() =>
              startSimulating(async () => {
                await simulateApproval(orderId);
                router.refresh();
              })
            }
          >
            {simulating && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simular pagamento aprovado
          </Button>
        </div>
      )}
    </section>
  );
}
