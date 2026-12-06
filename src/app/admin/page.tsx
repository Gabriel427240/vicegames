import { sql } from "drizzle-orm";
import Link from "next/link";
import { withDb } from "@/db";
import { AdminTitle, Card, Stat, Table } from "@/features/admin/ui";
import {
  formatDateTime,
  orderCode,
  OrderStatusBadge,
} from "@/features/orders/components/order-status";
import type { OrderStatus } from "@/features/orders/queries";
import { formatBRL } from "@/lib/utils/money";

export const dynamic = "force-dynamic";

type Numbers = {
  today_cents: number;
  today_orders: number;
  week_cents: number;
  week_orders: number;
  pending: number;
  waiting_key: number;
};

export default async function AdminHome() {
  const data = await withDb(async (db) => {
    const [n] = (await db.execute(sql`
      select
        coalesce(sum(total_cents) filter (where paid_at >= date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'), 0)::int as today_cents,
        count(*) filter (where paid_at >= date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')::int as today_orders,
        coalesce(sum(total_cents) filter (where paid_at >= now() - interval '7 days'), 0)::int as week_cents,
        count(*) filter (where paid_at >= now() - interval '7 days')::int as week_orders,
        count(*) filter (where status = 'pending' and created_at > now() - interval '30 minutes')::int as pending,
        count(*) filter (where status = 'paid')::int as waiting_key
      from orders where status in ('pending','paid','delivered')`)) as unknown as Numbers[];

    const lowStock = (await db.execute(sql`
      select g.title, pl.name as platform, p.id,
        (select count(*)::int from key_inventory k where k.product_id = p.id and k.status = 'available') as stock
      from products p join games g on g.id = p.game_id join platforms pl on pl.id = p.platform_id
      where p.active and not p.preorder
      order by stock asc, g.title limit 8`)) as unknown as {
      title: string;
      platform: string;
      id: string;
      stock: number;
    }[];

    const recent = (await db.execute(sql`
      select o.id, o.status, o.total_cents, to_json(o.created_at) #>> '{}' as created_at, u.email
      from orders o join auth.users u on u.id = o.user_id
      order by o.created_at desc limit 8`)) as unknown as {
      id: string;
      status: OrderStatus;
      total_cents: number;
      created_at: string;
      email: string;
    }[];
    return { n: n!, lowStock, recent };
  });

  if (!data) return <p className="text-muted">Banco de dados não configurado.</p>;
  const { n, lowStock, recent } = data;

  return (
    <>
      <AdminTitle title="Painel" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Vendas hoje"
          value={formatBRL(Number(n.today_cents))}
          hint={`${n.today_orders} pedidos pagos`}
        />
        <Stat
          label="Últimos 7 dias"
          value={formatBRL(Number(n.week_cents))}
          hint={`${n.week_orders} pedidos pagos`}
        />
        <Stat
          label="Aguardando pagamento"
          value={String(n.pending)}
          hint="Pix gerado nos últimos 30 min"
        />
        <Stat
          label="Pagos sem chave"
          value={String(n.waiting_key)}
          hint="Pré-venda ou falta de estoque"
          tone={n.waiting_key > 0 ? "warn" : "ok"}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_22rem]">
        <section aria-labelledby="recentes">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="recentes" className="font-display-heavy text-2xl">
              Últimos pedidos
            </h2>
            <Link href="/admin/pedidos" className="text-sm text-brand hover:underline">
              Ver todos
            </Link>
          </div>
          <Table>
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Data</th>
                <th>Status</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link
                      href={`/admin/pedidos/${o.id}`}
                      className="font-semibold hover:text-brand"
                    >
                      #{orderCode(o.id)}
                    </Link>
                  </td>
                  <td className="text-muted">{o.email}</td>
                  <td className="text-muted">{formatDateTime(o.created_at)}</td>
                  <td>
                    <OrderStatusBadge status={o.status} className="text-xs" />
                  </td>
                  <td className="text-right tabular-nums">{formatBRL(Number(o.total_cents))}</td>
                </tr>
              ))}
              {!recent.length && (
                <tr>
                  <td colSpan={5} className="text-center text-muted">
                    Nenhum pedido ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </section>

        <section aria-labelledby="estoque">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="estoque" className="font-display-heavy text-2xl">
              Estoque baixo
            </h2>
            <Link href="/admin/chaves" className="text-sm text-brand hover:underline">
              Importar chaves
            </Link>
          </div>
          <Card className="p-0">
            <ul className="divide-y divide-border/60">
              {lowStock.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                >
                  <span className="min-w-0">
                    <span className="line-clamp-1">{p.title}</span>
                    <span className="text-xs text-muted">{p.platform}</span>
                  </span>
                  <span
                    className={
                      p.stock === 0
                        ? "font-bold text-danger"
                        : p.stock < 3
                          ? "font-bold text-brand"
                          : "text-muted"
                    }
                  >
                    {p.stock}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      </div>
    </>
  );
}
