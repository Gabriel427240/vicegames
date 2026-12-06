import { ChevronRight, KeyRound, LogOut, Package, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getProfile, isProfileComplete } from "@/features/auth/profile";
import { requireUser } from "@/features/auth/session";
import { formatDateTime, orderCode, OrderStatusBadge } from "@/features/orders/components/order-status";
import { listOrders } from "@/features/orders/queries";
import { formatBRL } from "@/lib/utils/money";

export const metadata: Metadata = {
  title: "Minha conta",
  robots: { index: false },
};

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function ContaPage({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const user = await requireUser("/conta");
  const [orders, profile] = await Promise.all([listOrders(user.id), getProfile(user.id)]);
  const complete = isProfileComplete(profile);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 pt-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display-heavy text-4xl sm:text-5xl">Minha conta</h1>
          <p className="text-sm text-muted">{user.email}</p>
        </div>
        <form action="/auth/sair" method="post">
          <Button type="submit" variant="secondary" size="sm">
            <LogOut aria-hidden="true" />
            Sair
          </Button>
        </form>
      </div>

      {q.confirmado && (
        <p role="status" className="rounded-md border border-success/40 bg-success/10 p-3 text-sm text-success">
          E-mail confirmado. Sua conta está ativa.
        </p>
      )}
      {!complete && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-brand/40 bg-brand/10 p-3 text-sm">
          <span>Complete seu cadastro (CPF, celular e endereço) para poder comprar.</span>
          <Button asChild size="sm">
            <Link href="/conta/dados?completar=1&next=/conta">Completar agora</Link>
          </Button>
        </div>
      )}

      <nav aria-label="Configurações da conta" className="grid gap-2 sm:grid-cols-2">
        <Link
          href="/conta/dados"
          className="flex min-h-14 items-center gap-3 rounded-2xl border border-white/10 bg-surface/85 px-4 transition-colors hover:border-brand/60"
        >
          <UserRound className="size-5 text-brand" aria-hidden="true" />
          <span className="flex-1 font-semibold">Meus dados e endereço</span>
          <ChevronRight className="size-5 text-subtle" aria-hidden="true" />
        </Link>
        <Link
          href="/conta/nova-senha"
          className="flex min-h-14 items-center gap-3 rounded-2xl border border-white/10 bg-surface/85 px-4 transition-colors hover:border-brand/60"
        >
          <KeyRound className="size-5 text-brand" aria-hidden="true" />
          <span className="flex-1 font-semibold">Trocar senha</span>
          <ChevronRight className="size-5 text-subtle" aria-hidden="true" />
        </Link>
      </nav>

      <section aria-labelledby="pedidos" className="flex flex-col gap-3">
        <h2 id="pedidos" className="font-display-heavy text-2xl">
          Meus pedidos
        </h2>
        {orders.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface p-10 text-center">
            <Package className="size-10 text-subtle" aria-hidden="true" />
            <p className="text-muted">Você ainda não fez nenhum pedido.</p>
            <Button asChild>
              <Link href="/jogos">Ver jogos</Link>
            </Button>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {orders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/pedido/${o.id}`}
                  className="flex items-center gap-4 rounded-2xl border border-white/10 bg-surface/85 p-4 transition-colors hover:border-brand/60"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      #{orderCode(o.id)} <span className="font-normal text-muted">• {formatDateTime(o.createdAt)}</span>
                    </p>
                    <p className="line-clamp-1 text-sm text-muted">
                      {o.firstTitle}
                      {o.items > 1 ? ` e mais ${o.items - 1}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <OrderStatusBadge status={o.status} className="text-xs" />
                    <span className="text-sm tabular-nums">{formatBRL(o.totalCents)}</span>
                  </div>
                  <ChevronRight className="size-5 text-subtle" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
