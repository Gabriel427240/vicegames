import { sql } from "drizzle-orm";
import Link from "next/link";
import { withDb } from "@/db";
import { AdminTitle, inputClass, Table } from "@/features/admin/ui";
import { cn } from "@/lib/utils/cn";

export const metadata = { title: "Chaves" };
export const dynamic = "force-dynamic";

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminChaves({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const busca = typeof q.q === "string" ? q.q.trim().slice(0, 80) : "";
  const rows =
    (await withDb((db) =>
      db.execute(sql`
        select p.id, g.title, pl.name as platform, p.edition, p.preorder, p.active,
          count(k.id) filter (where k.status = 'available')::int as available,
          count(k.id) filter (where k.status = 'reserved')::int as reserved,
          count(k.id) filter (where k.status = 'sold')::int as sold,
          (select count(*)::int from order_items oi join orders o on o.id = oi.order_id
             where oi.product_id = p.id and o.status = 'paid' and oi.key_id is null) as waiting
        from products p
        join games g on g.id = p.game_id
        join platforms pl on pl.id = p.platform_id
        left join key_inventory k on k.product_id = p.id
        where true ${busca ? sql`and g.title ilike ${"%" + busca + "%"}` : sql``}
        group by p.id, g.title, pl.name, pl.sort_order
        order by waiting desc, available asc, g.title, pl.sort_order
        limit 200`),
    )) ?? [];
  const products = rows as unknown as {
    id: string;
    title: string;
    platform: string;
    edition: string | null;
    preorder: boolean;
    active: boolean;
    available: number;
    reserved: number;
    sold: number;
    waiting: number;
  }[];

  return (
    <>
      <AdminTitle title="Chaves">
        <form role="search">
          <label htmlFor="busca" className="sr-only">
            Buscar jogo
          </label>
          <input
            id="busca"
            name="q"
            defaultValue={busca}
            placeholder="Buscar jogo"
            className={cn(inputClass, "w-64")}
          />
        </form>
      </AdminTitle>
      <p className="mb-4 text-sm text-muted">
        Produtos com pedidos aguardando chave aparecem primeiro. Clique para importar ou revogar
        chaves.
      </p>
      <Table>
        <thead>
          <tr>
            <th>Produto</th>
            <th className="text-right">Disponíveis</th>
            <th className="text-right">Reservadas</th>
            <th className="text-right">Vendidas</th>
            <th className="text-right">Aguardando</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} className={p.active ? "" : "opacity-50"}>
              <td>
                <Link href={`/admin/chaves/${p.id}`} className="font-semibold hover:text-brand">
                  {p.title}
                </Link>
                <span className="text-muted">
                  {" "}
                  • {p.platform}
                  {p.edition ? ` • ${p.edition}` : ""}
                </span>
                {p.preorder && <span className="ml-2 text-xs text-info">pré-venda</span>}
                {!p.active && <span className="ml-2 text-xs text-muted">inativo</span>}
              </td>
              <td
                className={cn(
                  "text-right tabular-nums",
                  p.available === 0 ? "font-bold text-danger" : p.available < 3 && "text-brand",
                )}
              >
                {p.available}
              </td>
              <td className="text-right text-muted tabular-nums">{p.reserved}</td>
              <td className="text-right text-muted tabular-nums">{p.sold}</td>
              <td
                className={cn(
                  "text-right tabular-nums",
                  p.waiting > 0 ? "font-bold text-brand" : "text-muted",
                )}
              >
                {p.waiting}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
