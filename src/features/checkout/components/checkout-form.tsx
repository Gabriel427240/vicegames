"use client";

import { CreditCard, Loader2, Lock, QrCode } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { getQuote } from "@/features/cart/actions";
import { useCart } from "@/features/cart/store";
import type { Quote } from "@/features/cart/types";
import { formatCpf, isValidCpf } from "@/lib/utils/cpf";
import { formatBRL } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";
import { placeOrder, type PlaceOrderResult } from "../actions";

type Failure = Extract<PlaceOrderResult, { ok: false }>["error"];

const ERRORS: Record<Failure, string> = {
  login: "Sua sessão expirou. Entre de novo para finalizar.",
  dados: "Confira os dados destacados e aceite os termos.",
  "cpf-em-uso": "Este CPF já está ligado a outra conta. Entre com a conta original ou fale com o suporte.",
  carrinho: "Preços ou estoque mudaram. Revise o carrinho antes de pagar.",
  cupom: "O cupom não vale mais.",
  estoque: "Uma das chaves acabou de ser vendida. Revise o carrinho.",
  indisponivel: "Os pagamentos ainda não estão abertos. Volte em breve!",
  "cartao-em-breve": "Pagamento com cartão chega em breve. Por enquanto, use o Pix.",
  pagamento: "Não conseguimos gerar o pagamento agora. Tente de novo em instantes.",
};

export function CheckoutForm({
  email,
  defaultName,
  defaultCpf,
  cardEnabled,
}: {
  email: string;
  defaultName: string;
  defaultCpf: string;
  cardEnabled: boolean;
}) {
  const router = useRouter();
  const { items, couponCode, hydrated, clear, setCoupon } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [method, setMethod] = useState<"pix" | "card">("pix");
  const [name, setName] = useState(defaultName);
  const [cpf, setCpf] = useState(formatCpf(defaultCpf));
  const [terms, setTerms] = useState(false);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<Failure | null>(null);
  const [pending, startTransition] = useTransition();
  /** Pedido criado: o carrinho é esvaziado, mas não deve voltar para /carrinho. */
  const placed = useRef(false);

  useEffect(() => {
    if (!hydrated || placed.current) return;
    if (!items.length) {
      router.replace("/carrinho");
      return;
    }
    void getQuote(items, couponCode).then(setQuote);
  }, [hydrated, items, couponCode, router]);

  const nameOk = name.trim().split(/\s+/).length >= 2 && name.trim().length >= 5;
  const cpfOk = isValidCpf(cpf);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setError(null);
    if (!nameOk || !cpfOk || !terms) {
      setError("dados");
      return;
    }
    startTransition(async () => {
      const res = await placeOrder({ items, method, fullName: name, cpf, acceptedTerms: true, couponCode });
      if (res.ok) {
        placed.current = true;
        router.push(`/pedido/${res.orderId}`);
        clear();
        return;
      }
      setError(res.error);
      if (res.error === "login") router.push("/entrar?next=/checkout");
      if (res.quote) setQuote(res.quote);
    });
  }

  if (!quote) {
    return <div className="h-96 animate-pulse rounded-2xl bg-surface" aria-busy="true" />;
  }

  const total = method === "pix" ? quote.pixTotalCents : quote.totalCents;
  const couponProblem = quote.couponError ?? (error === "cupom" ? ERRORS.cupom : null);
  const fieldClass = (invalid: boolean) =>
    cn(
      "h-12 w-full rounded-md border bg-surface px-4 text-base outline-none placeholder:text-subtle focus-visible:ring-2 focus-visible:ring-brand/40",
      invalid ? "border-danger" : "border-border focus-visible:border-brand",
    );

  return (
    <form onSubmit={submit} noValidate className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="flex flex-col gap-6">
        <section aria-labelledby="dados" className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-surface/85 p-5 sm:p-6">
          <h2 id="dados" className="font-display-heavy text-2xl">
            1. Seus dados
          </h2>
          <p className="text-sm text-muted">
            A chave vai para <strong className="text-foreground">{email}</strong> e fica salva em “Meus pedidos”.
          </p>
          <div className="flex flex-col gap-2">
            <label htmlFor="nome" className="text-sm font-semibold">
              Nome completo
            </label>
            <input
              id="nome"
              autoComplete="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error === "dados") setError(null);
              }}
              aria-invalid={touched && !nameOk ? true : undefined}
              aria-describedby={touched && !nameOk ? "nome-erro" : undefined}
              className={fieldClass(touched && !nameOk)}
            />
            {touched && !nameOk && (
              <p id="nome-erro" className="text-sm text-danger">
                Digite nome e sobrenome.
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="cpf" className="text-sm font-semibold">
              CPF
            </label>
            <input
              id="cpf"
              inputMode="numeric"
              autoComplete="off"
              placeholder="000.000.000-00"
              value={cpf}
              onChange={(e) => {
                setCpf(formatCpf(e.target.value));
                if (error === "dados") setError(null);
              }}
              aria-invalid={touched && !cpfOk ? true : undefined}
              aria-describedby={touched && !cpfOk ? "cpf-erro" : "cpf-ajuda"}
              className={fieldClass(touched && !cpfOk)}
            />
            {touched && !cpfOk ? (
              <p id="cpf-erro" className="text-sm text-danger">
                CPF inválido. Confira os números.
              </p>
            ) : (
              <p id="cpf-ajuda" className="text-sm text-subtle">
                Exigido pelo Banco Central para pagamentos com Pix.
              </p>
            )}
          </div>
        </section>

        <fieldset className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-surface/85 p-5 sm:p-6">
          <legend className="sr-only">Forma de pagamento</legend>
          <h2 className="font-display-heavy text-2xl" aria-hidden="true">
            2. Pagamento
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <PayOption
              checked={method === "pix"}
              onChange={() => setMethod("pix")}
              icon={<QrCode className="size-6" aria-hidden="true" />}
              title="Pix"
              detail={`${formatBRL(quote.pixTotalCents)} • aprovação na hora`}
              badge="5% OFF"
            />
            <PayOption
              checked={method === "card"}
              onChange={() => setMethod("card")}
              disabled={!cardEnabled}
              icon={<CreditCard className="size-6" aria-hidden="true" />}
              title="Cartão de crédito"
              detail={
                cardEnabled
                  ? `${formatBRL(quote.totalCents)} em até ${quote.installments.count}x sem juros`
                  : "Em breve"
              }
            />
          </div>
        </fieldset>
      </div>

      <aside aria-labelledby="resumo-checkout" className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-surface/85 p-5 lg:sticky lg:top-40">
        <h2 id="resumo-checkout" className="font-display-heavy text-2xl">
          Resumo
        </h2>
        <ul className="flex flex-col gap-2 text-sm">
          {quote.lines.map((l) => (
            <li key={l.productId} className="flex justify-between gap-3">
              <span className="min-w-0 text-muted">
                <span className="line-clamp-1 text-foreground">{l.title}</span>
                {l.platformName} • {l.quantity}x
              </span>
              <span className="tabular-nums">{formatBRL(l.unitPriceCents * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-1 border-t border-border pt-4 text-sm">
          {quote.coupon && (
            <p className="flex justify-between text-success">
              <span>Cupom {quote.coupon.code}</span>
              <span className="tabular-nums">− {formatBRL(quote.coupon.discountCents)}</span>
            </p>
          )}
          {method === "pix" && (
            <p className="flex justify-between text-success">
              <span>Desconto no Pix</span>
              <span className="tabular-nums">− {formatBRL(quote.totalCents - quote.pixTotalCents)}</span>
            </p>
          )}
          <p className="flex items-baseline justify-between">
            <span className="text-muted">Total</span>
            <span className="font-display-heavy text-3xl text-brand tabular-nums">{formatBRL(total)}</span>
          </p>
        </div>

        <label className="flex items-start gap-3 text-sm text-muted">
          <input
            type="checkbox"
            checked={terms}
            onChange={(e) => {
              setTerms(e.target.checked);
              if (error === "dados") setError(null);
            }}
            aria-invalid={touched && !terms ? true : undefined}
            className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand)]"
          />
          <span>
            Li e aceito os termos de compra. Sei que o código é liberado após a confirmação do pagamento e
            que a garantia é de 7 dias para problemas com o código.
          </span>
        </label>

        {couponProblem && couponCode && (
          <div role="alert" className="flex flex-col items-start gap-2 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
            <span>
              Cupom {couponCode}: {couponProblem}
            </span>
            <button
              type="button"
              onClick={() => {
                setCoupon(null);
                if (error === "cupom") setError(null);
              }}
              className="min-h-9 font-semibold underline"
            >
              Continuar sem o cupom
            </button>
          </div>
        )}

        {error && error !== "cupom" && (
          <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
            {ERRORS[error]}{" "}
            {(error === "carrinho" || error === "estoque") && (
              <Link href="/carrinho" className="font-semibold underline">
                Ir para o carrinho
              </Link>
            )}
          </p>
        )}

        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Lock aria-hidden="true" />}
          {pending ? "Gerando pagamento…" : method === "pix" ? "Pagar com Pix" : "Pagar com cartão"}
        </Button>
        <p className="text-center text-xs text-subtle">Pagamento processado com segurança pelo Mercado Pago.</p>
      </aside>
    </form>
  );
}

function PayOption({
  checked,
  onChange,
  disabled,
  icon,
  title,
  detail,
  badge,
}: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  icon: React.ReactNode;
  title: string;
  detail: string;
  badge?: string;
}) {
  return (
    <label
      className={cn(
        "relative flex min-h-20 cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/40",
        checked ? "border-brand bg-brand/10" : "border-border hover:border-muted",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <input type="radio" name="metodo" checked={checked} onChange={onChange} disabled={disabled} className="sr-only" />
      <span className={checked ? "text-brand" : "text-muted"}>{icon}</span>
      <span className="flex flex-col">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-muted">{detail}</span>
      </span>
      {badge && (
        <span className="absolute top-2 right-2 rounded bg-success/15 px-1.5 py-0.5 text-xs font-bold text-success">
          {badge}
        </span>
      )}
    </label>
  );
}
