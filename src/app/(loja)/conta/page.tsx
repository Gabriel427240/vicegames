import { ChevronRight, LogOut, Package } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/features/auth/session";
import { formatDateTime, orderCode, OrderStatusBadge } from "@/features/orders/components/order-status";
import { listOrders } from "@/features/orders/queries";
import { formatBRL } from "@/lib/utils/money";

export const metadata: Metadata = {
  title: "Minha conta",
  robots: { index: false },
};

export default async function ContaPage() {
  const user = await requireUser("/conta");
  const orders = await listOrders(user.id);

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
