"use client";

import { AlertTriangle, Minus, Plus, ShieldCheck, ShoppingCart, Trash2, Zap } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { GameCover } from "@/features/catalog/components/game-cover";
import { formatBRL } from "@/lib/utils/money";
import { getQuote } from "../actions";
import { useCart } from "../store";
import { MAX_QTY, type Quote, type QuoteLine } from "../types";
import { CouponField } from "./coupon-field";

const ISSUE_TEXT: Record<NonNullable<QuoteLine["issue"]>, string> = {
  indisponivel: "Produto indisponível.",
  "sem-estoque": "Esgotado. Remova do carrinho para continuar.",
  "estoque-parcial": "Estoque menor que a quantidade pedida: ajustamos para o disponível.",
};

export function CartView() {
  const { items, couponCode, hydrated, setQuantity, remove, setCoupon } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const request = useRef(0);

  // Pede o orçamento ao servidor sempre que o carrinho muda.
  useEffect(() => {
    if (!hydrated) return;
    if (!items.length) {
      setQuote(null);
      setLoading(false);
      return;
    }
    const id = ++request.current;
    setLoading(true);
    getQuote(items, couponCode)
      .then((q) => {
        if (id !== request.current) return;
        setFailed(q === null);
        setQuote(q);
        // Cupom recusado: mostra o motivo e tira o código do carrinho.
        if (q?.couponError) {
          setCouponMsg(q.couponError);
          setCoupon(null);
        }
        // Some do carrinho o que não existe mais e ajusta quantidades ao estoque.
        if (q) {
          for (const removedId of q.removed) remove(removedId);
          for (const l of q.lines) {
            if (l.issue === "estoque-parcial") setQuantity(l.productId, l.quantity);
          }
        }
      })
      .catch(() => id === request.current && setFailed(true))
      .finally(() => id === request.current && setLoading(false));
  }, [items, couponCode, hydrated, remove, setQuantity, setCoupon]);

  if (!hydrated || (loading && !quote)) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]" aria-busy="true">
        <div className="flex flex-col gap-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-surface" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-surface" />
        <span className="sr-only">Carregando o carrinho…</span>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-surface px-6 py-16 text-center">
        <ShoppingCart className="size-12 text-subtle" aria-hidden="true" />
        <p className="font-display-heavy text-3xl">Seu carrinho está vazio</p>
        <p className="max-w-sm text-muted">Escolha um jogo e a chave chega no seu e-mail assim que o pagamento for confirmado.</p>
        <Button asChild size="lg">
          <Link href="/jogos">Ver jogos</Link>
        </Button>
      </div>
    );
  }

  if (failed || !quote) {
    return (
      <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 p-6 text-danger">
        Não conseguimos carregar os preços agora. Atualize a página em instantes.
      </div>
    );
  }

  const outOfStock = quote.lines.some((l) => l.issue === "sem-estoque");
  const savings = quote.totalCents - quote.pixTotalCents;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
      <ul className="flex flex-col gap-3" aria-label="Itens do carrinho">
        {quote.lines.map((l) => (
          <li
            key={l.productId}
            className="flex gap-4 rounded-2xl border border-white/10 bg-surface/85 p-3 sm:p-4"
          >
            <Link href={`/jogo/${l.gameSlug}?plataforma=${l.platformSlug}`} className="w-20 shrink-0 sm:w-24">
              <GameCover
                slug={l.gameSlug}
                title={l.title}
                coverUrl={l.coverUrl}
                family={l.platformFamily}
                sizes="96px"
                className="rounded-lg"
              />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/jogo/${l.gameSlug}?plataforma=${l.platformSlug}`}
                    className="line-clamp-2 font-semibold hover:text-brand"
                  >
                    {l.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {l.platformName}
                    {l.edition ? ` • ${l.edition}` : ""}
                    {l.preorder ? " • Pré-venda" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(l.productId)}
                  aria-label={`Remover ${l.title} do carrinho`}
                  className="grid size-11 shrink-0 place-items-center rounded-full text-subtle transition-colors hover:bg-danger/15 hover:text-danger"
                >
                  <Trash2 className="size-5" aria-hidden="true" />
                </button>
              </div>

              {l.issue && (
                <p className="flex items-center gap-2 text-sm text-brand">
                  <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                  {ISSUE_TEXT[l.issue]}
                </p>
              )}

              <div className="mt-auto flex flex-wrap items-end justify-between gap-3">
                <div
                  className="flex items-center rounded-full border border-border"
                  role="group"
                  aria-label={`Quantidade de ${l.title}`}
                >
                  <button
                    type="button"
                    onClick={() => setQuantity(l.productId, l.requested - 1)}
                    disabled={l.requested <= 1}
                    aria-label="Diminuir quantidade"
                    className="grid size-11 place-items-center rounded-full disabled:opacity-40"
                  >
                    <Minus className="size-4" aria-hidden="true" />
                  </button>
                  <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">
                    {l.requested}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(l.productId, l.requested + 1)}
                    disabled={l.requested >= MAX_QTY || l.issue !== null}
                    aria-label="Aumentar quantidade"
                    className="grid size-11 place-items-center rounded-full disabled:opacity-40"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="text-right">
                  {l.oldPriceCents && (
                    <p className="text-xs text-subtle line-through">
                      {formatBRL(l.oldPriceCents * Math.max(l.quantity, 1))}
                    </p>
                  )}
                  <p className="font-display-heavy text-2xl">
                    {formatBRL(l.unitPriceCents * Math.max(l.quantity, 1))}
                  </p>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside
        aria-labelledby="resumo"
        className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-surface/85 p-5 lg:sticky lg:top-40"
      >
        <h2 id="resumo" className="font-display-heavy text-2xl">
          Resumo
        </h2>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="tabular-nums">{formatBRL(quote.subtotalCents)}</dd>
          </div>
          {quote.coupon && (
            <div className="flex justify-between text-success">
              <dt>Cupom {quote.coupon.code}</dt>
              <dd className="tabular-nums">− {formatBRL(quote.coupon.discountCents)}</dd>
            </div>
          )}
          <div className="flex justify-between text-success">
            <dt>Desconto no Pix</dt>
            <dd className="tabular-nums">− {formatBRL(savings)}</dd>
          </div>
        </dl>
        <div className="flex flex-col gap-1 border-t border-border pt-4">
          <p className="flex items-baseline justify-between">
            <span className="text-sm text-muted">No Pix</span>
            <span className="font-display-heavy text-3xl text-brand tabular-nums">
              {formatBRL(quote.pixTotalCents)}
            </span>
          </p>
          <p className="text-right text-sm text-muted">
            ou {formatBRL(quote.totalCents)} no cartão
            {quote.installments.count > 1 &&
              ` em até ${quote.installments.count}x de ${formatBRL(quote.installments.valueCents)} sem juros`}
          </p>
        </div>

        <CouponField
          applied={quote.coupon}
          error={couponMsg}
          busy={loading}
          onApply={(code) => {
            setCouponMsg(null);
            setCoupon(code);
          }}
          onRemove={() => setCoupon(null)}
        />

        {quote.blocked ? (
          <Button size="lg" disabled className="w-full">
            {outOfStock ? "Remova os itens esgotados" : "Revise o carrinho"}
          </Button>
        ) : (
          <Button asChild size="lg" className="w-full">
            <Link href="/checkout">
              <Zap aria-hidden="true" />
              Finalizar compra
            </Link>
          </Button>
        )}
        <Link href="/jogos" className="text-center text-sm text-muted hover:text-foreground">
          Continuar comprando
        </Link>
        <p className="flex items-center justify-center gap-2 text-xs text-subtle">
          <ShieldCheck className="size-4 text-success" aria-hidden="true" />
          Pagamento seguro • Chave oficial • Entrega imediata
        </p>
      </aside>
    </div>
  );
}
