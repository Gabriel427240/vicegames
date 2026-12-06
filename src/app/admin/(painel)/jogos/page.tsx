import { sql } from "drizzle-orm";
import { Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { withDb } from "@/db";
import { AdminTitle, inputClass, Table } from "@/features/admin/ui";
import { formatBRL } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

export const metadata = { title: "Jogos e preços" };
export const dynamic = "force-dynamic";

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminJogos({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const busca = typeof q.q === "string" ? q.q.trim().slice(0, 80) : "";
  const rows =
    (await withDb((db) =>
      db.execute(sql`
        select g.id, g.slug, g.title, g.cover_url,
          count(p.id)::int as products, count(p.id) filter (where p.active)::int as active,
          min(p.price_cents) filter (where p.active) as min_price,
          bool_or(p.preorder) as preorder
        from games g left join products p on p.game_id = g.id
        where true ${busca ? sql`and g.title ilike ${"%" + busca + "%"}` : sql``}
        group by g.id order by g.title limit 300`),
    )) ?? [];
  const games = rows as unknown as {
    id: string;
    slug: string;
    title: string;
    cover_url: string | null;
    products: number;
    active: number;
    min_price: number | null;
    preorder: boolean | null;
  }[];

  return (
    <>
      <AdminTitle title="Jogos e preços">
        <div className="flex flex-wrap gap-2">
          <form role="search">
            <label htmlFor="busca" className="sr-only">
              Buscar jogo
            </label>
            <input id="busca" name="q" defaultValue={busca} placeholder="Buscar jogo" className={cn(inputClass, "w-56")} />
          </form>
          <Button asChild>
            <Link href="/admin/jogos/novo">
              <Plus aria-hidden="true" />
              Novo jogo
            </Link>
          </Button>
        </div>
      </AdminTitle>
      <Table>
        <thead>
          <tr>
            <th>Jogo</th>
            <th className="text-right">Produtos ativos</th>
            <th className="text-right">A partir de</th>
            <th>Loja</th>
          </tr>
        </thead>
        <tbody>
          {games.map((g) => (
            <tr key={g.id}>
              <td>
                <Link href={`/admin/jogos/${g.id}`} className="flex items-center gap-3 font-semibold hover:text-brand">
                  <span className="relative aspect-[3/4] w-8 shrink-0 overflow-hidden rounded bg-surface-raised">
                    {g.cover_url && <Image src={g.cover_url} alt="" fill sizes="32px" className="object-cover" />}
                  </span>
                  {g.title}
                  {g.preorder && <span className="text-xs font-normal text-info">pré-venda</span>}
                </Link>
              </td>
              <td className="text-right tabular-nums">
                {g.active}/{g.products}
              </td>
              <td className="text-right tabular-nums">{g.min_price === null ? "—" : formatBRL(Number(g.min_price))}</td>
              <td>
                <Link href={`/jogo/${g.slug}`} target="_blank" className="text-sm text-muted hover:text-foreground">
                  Ver na loja ↗
                </Link>
              </td>
            </tr>
          ))}
          {!games.length && (
            <tr>
              <td colSpan={4} className="text-center text-muted">
                Nenhum jogo encontrado.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
    </>
  );
}
