import { CalendarClock, PartyPopper } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/features/auth/session";
import { GameCover } from "@/features/catalog/components/game-cover";
import { FAMILY_META } from "@/features/catalog/platform-meta";
import { KeysPanel } from "@/features/orders/components/keys-panel";
import { formatDateTime, orderCode, OrderStatusBadge } from "@/features/orders/components/order-status";
import { PixPanel } from "@/features/orders/components/pix-panel";
import { getOrder } from "@/features/orders/queries";
import { canSimulate } from "@/lib/payments";
import { formatBRL } from "@/lib/utils/money";

export const metadata: Metadata = {
  title: "Pedido",
  robots: { index: false },
};

type Params = Promise<{ id: string }>;

export default async function PedidoPage({ params }: { params: Params }) {
  const { id } = await params;
  const user = await requireUser(`/pedido/${id}`);
  const order = await getOrder(id, user.id);
  if (!order) notFound();

  const delivered = order.items.filter((i) => i.delivered);
  const waitingLaunch = order.items.filter((i) => !i.delivered && i.preorder);
  const paid = order.status === "paid" || order.status === "delivered";
  const families = [...new Set(delivered.map((i) => i.platformFamily))];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 pt-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display-heavy text-4xl">Pedido #{orderCode(order.id)}</h1>
          <p className="text-sm text-muted">Feito em {formatDateTime(order.createdAt)}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      {order.status === "pending" && (
        <PixPanel
          orderId={order.id}
          qrCode={order.payment?.qrCode ?? null}
          qrCodeBase64={order.payment?.qrCodeBase64 ?? null}
          expiresAt={order.payment?.expiresAt ?? null}
          method={order.method}
          simulate={canSimulate() && order.payment?.gateway === "simulado"}
        />
      )}

      {paid && (
        <p className="flex items-center gap-3 rounded-2xl border border-success/40 bg-success/10 p-4 text-success">
          <PartyPopper className="size-6 shrink-0" aria-hidden="true" />
          Pagamento confirmado! Obrigado pela compra.
        </p>
      )}

      {paid && delivered.length > 0 && (
        <KeysPanel
          orderId={order.id}
          items={delivered.map((i) => ({ id: i.id, title: i.title, platformName: i.platformName }))}
        />
      )}

      {paid && waitingLaunch.length > 0 && (
        <p className="flex items-center gap-3 rounded-2xl border border-info/40 bg-info/10 p-4 text-sm text-info">
          <CalendarClock className="size-5 shrink-0" aria-hidden="true" />
          {waitingLaunch.length === 1 ? "1 item de pré-venda" : `${waitingLaunch.length} itens de pré-venda`}: a
          chave aparece aqui e chega por e-mail no dia do lançamento.
        </p>
      )}

      {order.status === "paid" && delivered.length === 0 && waitingLaunch.length === 0 && (
        <p className="rounded-2xl border border-brand/40 bg-brand/10 p-4 text-sm text-brand">
          Estamos separando sua chave. Ela aparece aqui em instantes; se demorar, fale com o suporte.
        </p>
      )}

      {order.status === "cancelled" && (
        <p className="rounded-2xl border border-border bg-surface p-4 text-sm text-muted">
          Este pedido foi cancelado (o pagamento não foi feito a tempo). Nenhum valor foi cobrado.{" "}
          <Link href="/carrinho" className="font-semibold text-foreground underline">
            Fazer novo pedido
          </Link>
        </p>
      )}

      <section aria-labelledby="itens" className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-surface/85 p-5">
        <h2 id="itens" className="font-display-heavy text-2xl">
          Itens
        </h2>
        <ul className="flex flex-col gap-3">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-center gap-3">
              <div className="w-12 shrink-0">
                <GameCover slug={i.gameSlug} title={i.title} coverUrl={i.coverUrl} family={i.platformFamily} sizes="48px" className="rounded-md" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 font-semibold">{i.title}</p>
                <p className="text-sm text-muted">
                  {i.platformName}
                  {i.preorder ? " • Pré-venda" : ""}
                </p>
              </div>
              <span className="tabular-nums">{formatBRL(i.unitPriceCents)}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-1 border-t border-border pt-3 text-sm">
          {order.discountCents > 0 && (
            <div className="flex justify-between text-success">
              <dt>
                {order.couponCode
                  ? `Desconto (cupom ${order.couponCode}${order.method === "pix" ? " + Pix" : ""})`
                  : "Desconto no Pix"}
              </dt>
              <dd className="tabular-nums">− {formatBRL(order.discountCents)}</dd>
            </div>
          )}
          <div className="flex justify-between text-base font-semibold">
            <dt>Total ({order.method === "pix" ? "Pix" : "cartão"})</dt>
            <dd className="tabular-nums">{formatBRL(order.totalCents)}</dd>
          </div>
        </dl>
      </section>

      {paid && families.length > 0 && (
        <section aria-labelledby="ativar" className="flex flex-col gap-3">
          <h2 id="ativar" className="font-display-heavy text-2xl">
            Como ativar
          </h2>
          {families.map((f) => (
            <div key={f} className="rounded-2xl border border-white/10 bg-surface/85 p-5">
              <p className="mb-2 font-semibold">{FAMILY_META[f].label}</p>
              <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-muted">
                {FAMILY_META[f].activation.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          ))}
        </section>
      )}

      <Link href="/conta" className="text-center text-sm text-muted hover:text-foreground">
        Ver todos os meus pedidos
      </Link>
    </div>
  );
}
