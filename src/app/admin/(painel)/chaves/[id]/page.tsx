import { sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { withDb } from "@/db";
import { ImportKeysForm, RevokeKeysForm } from "@/features/admin/components/key-forms";
import { AdminTitle, Card, Stat, Table } from "@/features/admin/ui";
import { formatDateTime } from "@/features/orders/components/order-status";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export default async function AdminChavesProduto({ params }: { params: Params }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await withDb(async (db) => {
    const [p] = (await db.execute(sql`
      select p.id, g.title, pl.name as platform, p.edition, p.preorder,
        count(k.id) filter (where k.status = 'available')::int as available,
        count(k.id) filter (where k.status = 'reserved')::int as reserved,
        count(k.id) filter (where k.status = 'sold')::int as sold,
        count(k.id) filter (where k.status = 'revoked')::int as revoked
      from products p join games g on g.id = p.game_id join platforms pl on pl.id = p.platform_id
      left join key_inventory k on k.product_id = p.id
      where p.id = ${id} group by p.id, g.title, pl.name`)) as unknown as {
      id: string;
      title: string;
      platform: string;
      edition: string | null;
      preorder: boolean;
      available: number;
      reserved: number;
      sold: number;
      revoked: number;
    }[];
    if (!p) return null;
    // Lotes importados (sem expor códigos).
    const batches = (await db.execute(sql`
      select source, batch, count(*)::int as total,
        count(*) filter (where status = 'available')::int as available,
        to_json(min(created_at)) #>> '{}' as first_at
      from key_inventory where product_id = ${id}
      group by source, batch order by min(created_at) desc limit 20`)) as unknown as {
      source: string;
      batch: string | null;
      total: number;
      available: number;
      first_at: string;
    }[];
    return { p, batches };
  });
  if (!data) notFound();
  const { p, batches } = data;

  return (
    <>
      <Link href="/admin/chaves" className="text-sm text-muted hover:text-foreground">
        ← Chaves
      </Link>
      <AdminTitle title={p.title} />
      <p className="-mt-4 mb-6 text-muted">
        {p.platform}
        {p.edition ? ` • ${p.edition}` : ""}
        {p.preorder ? " • Pré-venda" : ""}
      </p>
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat
          label="Disponíveis"
          value={String(p.available)}
          tone={p.available === 0 ? "warn" : "ok"}
        />
        <Stat label="Reservadas" value={String(p.reserved)} />
        <Stat label="Vendidas" value={String(p.sold)} />
        <Stat label="Revogadas" value={String(p.revoked)} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_24rem]">
        <Card>
          <h2 className="mb-4 font-display-heavy text-2xl">Importar chaves</h2>
          <ImportKeysForm productId={p.id} />
        </Card>
        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="mb-3 font-display-heavy text-xl">Revogar chaves</h2>
            <RevokeKeysForm productId={p.id} />
          </Card>
        </div>
      </div>

      <h2 className="mt-6 mb-3 font-display-heavy text-2xl">Lotes importados</h2>
      <Table>
        <thead>
          <tr>
            <th>Fornecedor</th>
            <th>Lote</th>
            <th>Importado em</th>
            <th className="text-right">Total</th>
            <th className="text-right">Disponíveis</th>
          </tr>
        </thead>
        <tbody>
          {batches.map((b, i) => (
            <tr key={i}>
              <td>{b.source}</td>
              <td className="text-muted">{b.batch ?? "—"}</td>
              <td className="text-muted">{formatDateTime(b.first_at)}</td>
              <td className="text-right tabular-nums">{b.total}</td>
              <td className="text-right tabular-nums">{b.available}</td>
            </tr>
          ))}
          {!batches.length && (
            <tr>
              <td colSpan={5} className="text-center text-muted">
                Nenhuma chave importada.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
    </>
  );
}
