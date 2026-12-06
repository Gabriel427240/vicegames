import { sql } from "drizzle-orm";
import Link from "next/link";
import { withDb } from "@/db";
import { ActionButton } from "@/features/admin/components/action-button";
import { FlashForm, type FlashProductOption } from "@/features/admin/components/flash-form";
import { endFlashSale } from "@/features/admin/flash-actions";
import { AdminTitle, Card, Table } from "@/features/admin/ui";
import { formatBrasilia } from "@/lib/utils/datetime";
import { formatBRL } from "@/lib/utils/money";

export const metadata = { title: "Ofertas relâmpago" };
export const dynamic = "force-dynamic";

type Row = {
  id: string;
  price_cents: number;
  starts_at: Date;
  ends_at: Date;
  product_price: number;
  title: string;
  game_id: string;
  game_slug: string;
  platform: string;
  edition: string | null;
  state: "ativa" | "agendada" | "encerrada";
  sold: number;
};

const STATE = {
  ativa: { label: "No ar", cls: "bg-success/15 text-success" },
  agendada: { label: "Agendada", cls: "bg-brand/15 text-brand" },
  encerrada: { label: "Encerrada", cls: "bg-white/5 text-subtle" },
} as const;

export default async function AdminOfertas() {
  const data = await withDb(async (db) => {
    const offers = (await db.execute(sql`
      select f.id, f.price_cents, f.starts_at, f.ends_at, p.price_cents as product_price,
        g.title, g.id as game_id, g.slug as game_slug, pl.name as platform, p.edition,
        case when now() < f.starts_at then 'agendada' when now() < f.ends_at then 'ativa' else 'encerrada' end as state,
        (select count(*)::int from order_items oi join orders o on o.id = oi.order_id
          where oi.product_id = f.product_id and o.status in ('paid', 'delivered')
            and o.paid_at between f.starts_at and f.ends_at and oi.unit_price_cents = f.price_cents) as sold
      from flash_sales f
      join products p on p.id = f.product_id
      join games g on g.id = p.game_id
      join platforms pl on pl.id = p.platform_id
      where f.ends_at > now() - interval '30 days'
      order by (case when now() < f.ends_at then 0 else 1 end), f.starts_at
      limit 200`)) as unknown as Row[];
    const products = (await db.execute(sql`
      select p.id, g.title || ' — ' || pl.name || coalesce(' (' || p.edition || ')', '') as label, p.price_cents
      from products p join games g on g.id = p.game_id join platforms pl on pl.id = p.platform_id
      where p.active order by g.title, pl.sort_order`)) as unknown as { id: string; label: string; price_cents: number }[];
    return { offers, products };
  });
  const offers = data?.offers ?? [];
  const products: FlashProductOption[] = (data?.products ?? []).map((p) => ({
    id: p.id,
    label: p.label,
    priceCents: Number(p.price_cents),
  }));

  return (
    <>
      <AdminTitle title="Ofertas relâmpago" />
      <p className="mb-4 text-sm text-muted">
        Preço menor por tempo limitado, com contagem regressiva na home e na página do jogo. A loja atualiza em até 5 minutos.
      </p>

      <Card className="mb-8">
        <h2 className="mb-3 font-semibold">Nova oferta</h2>
        <FlashForm products={products} />
      </Card>

      <h2 className="mb-3 font-display-heavy text-2xl">Ofertas</h2>
      {offers.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-6 text-center text-muted">Nenhuma oferta nos últimos 30 dias.</p>
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Produto</th>
              <th className="text-right">Preço</th>
              <th>Situação</th>
              <th>Período</th>
              <th className="text-right">Vendidos</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {offers.map((o) => {
              const off = Math.round((1 - Number(o.price_cents) / Number(o.product_price)) * 100);
              return (
                <tr key={o.id}>
                  <td>
                    <Link href={`/admin/jogos/${o.game_id}`} className="font-semibold hover:text-brand">
                      {o.title}
                    </Link>
                    <span className="block text-xs text-muted">
                      {o.platform}
                      {o.edition ? ` • ${o.edition}` : ""}
                    </span>
                  </td>
                  <td className="text-right tabular-nums">
                    <span className="font-semibold">{formatBRL(Number(o.price_cents))}</span>
                    <span className="block text-xs text-subtle">
                      <s>{formatBRL(Number(o.product_price))}</s> {off > 0 ? `−${off}%` : ""}
                    </span>
                  </td>
                  <td>
                    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${STATE[o.state].cls}`}>{STATE[o.state].label}</span>
                  </td>
                  <td className="text-xs text-muted">
                    {formatBrasilia(o.starts_at)}
                    <br />
                    até {formatBrasilia(o.ends_at)}
                  </td>
                  <td className="text-right tabular-nums">{o.sold}</td>
                  <td className="text-right">
                    {o.state !== "encerrada" && (
                      <ActionButton
                        action={endFlashSale.bind(null, o.id)}
                        label={o.state === "ativa" ? "Encerrar agora" : "Cancelar"}
                        confirm={o.state === "ativa" ? `Encerrar a oferta de ${o.title} agora?` : `Cancelar a oferta agendada de ${o.title}?`}
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}
