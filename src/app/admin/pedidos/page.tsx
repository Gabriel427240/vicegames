import { sql } from "drizzle-orm";
import Link from "next/link";
import { withDb } from "@/db";
import { AdminTitle, inputClass, Table } from "@/features/admin/ui";
import {
  formatDateTime,
  orderCode,
  OrderStatusBadge,
} from "@/features/orders/components/order-status";
import type { OrderStatus } from "@/features/orders/queries";
import { formatBRL } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

export const metadata = { title: "Pedidos" };
export const dynamic = "force-dynamic";

const FILTERS: { value: string; label: string }[] = [
  { value: "", label: "Todos" },
  { value: "paid", label: "Pagos sem chave" },
  { value: "pending", label: "Aguardando" },
  { value: "delivered", label: "Entregues" },
  { value: "cancelled", label: "Cancelados" },
];

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminPedidos({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const status =
    typeof q.status === "string" && FILTERS.some((f) => f.value === q.status) ? q.status : "";
  const busca = typeof q.q === "string" ? q.q.trim().slice(0, 80) : "";

  const rows =
    (await withDb((db) =>
      db.execute(sql`
        select o.id, o.status, o.total_cents, o.payment_method, to_json(o.created_at) #>> '{}' as created_at,
               u.email, (select count(*)::int from order_items oi where oi.order_id = o.id) as items
        from orders o join auth.users u on u.id = o.user_id
        where true
          ${status ? sql`and o.status = ${status}` : sql``}
          ${busca ? sql`and (u.email ilike ${"%" + busca + "%"} or o.id::text ilike ${busca.toLowerCase() + "%"})` : sql``}
        order by o.created_at desc
        limit 100`),
    )) ?? [];
  const orders = rows as unknown as {
    id: string;
    status: OrderStatus;
    total_cents: number;
    payment_method: string;
    created_at: string;
    email: string;
    items: number;
  }[];

  return (
    <>
      <AdminTitle title="Pedidos" />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Filtrar por status" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Link
              key={f.value}
              href={f.value ? `/admin/pedidos?status=${f.value}` : "/admin/pedidos"}
              aria-current={status === f.value ? "page" : undefined}
              className={cn(
                "flex min-h-9 items-center rounded-full border px-3 text-sm",
                status === f.value
                  ? "border-brand bg-brand/10 text-foreground"
                  : "border-border text-muted hover:text-foreground",
              )}
            >
              {f.label}
            </Link>
          ))}
        </nav>
        <form className="flex gap-2" role="search">
          {status && <input type="hidden" name="status" value={status} />}
          <label htmlFor="busca" className="sr-only">
            Buscar pedido
          </label>
          <input
            id="busca"
            name="q"
            defaultValue={busca}
            placeholder="E-mail ou código do pedido"
            className={cn(inputClass, "w-72")}
          />
        </form>
      </div>

      <Table>
        <thead>
          <tr>
            <th>Pedido</th>
            <th>Cliente</th>
            <th>Data</th>
            <th>Itens</th>
            <th>Pagamento</th>
            <th>Status</th>
            <th className="text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>
                <Link href={`/admin/pedidos/${o.id}`} className="font-semibold hover:text-brand">
                  #{orderCode(o.id)}
                </Link>
              </td>
              <td className="text-muted">{o.email}</td>
              <td className="text-muted">{formatDateTime(o.created_at)}</td>
              <td>{o.items}</td>
              <td className="uppercase">{o.payment_method}</td>
              <td>
                <OrderStatusBadge status={o.status} className="text-xs" />
              </td>
              <td className="text-right tabular-nums">{formatBRL(Number(o.total_cents))}</td>
            </tr>
          ))}
          {!orders.length && (
            <tr>
              <td colSpan={7} className="text-center text-muted">
                Nenhum pedido encontrado.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
    </>
  );
}
