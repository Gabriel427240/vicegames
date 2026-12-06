import "server-only";
import { sql } from "drizzle-orm";
import { withDb } from "@/db";
import { priceDisplay } from "@/features/catalog/pricing";
import { applyPercentOff } from "@/lib/utils/money";
import { PIX_DISCOUNT_BP } from "@/features/catalog/pricing";
import type { CartItem, Quote, QuoteLine } from "./types";

type Db = Parameters<Parameters<typeof withDb>[0]>[0];

type Row = {
  id: string;
  game_slug: string;
  title: string;
  cover_url: string | null;
  pl_slug: string;
  pl_name: string;
  pl_family: QuoteLine["platformFamily"];
  edition: string | null;
  type: QuoteLine["type"];
  preorder: boolean;
  price: number;
  old_price: number | null;
  stock: number;
};

/**
 * Chave livre para venda: disponível, ou reservada por um pedido cuja reserva já venceu.
 * Usada no orçamento e na reserva (orders), para as duas contas baterem.
 */
export const freeKeySql = sql`(k.status = 'available' or (k.status = 'reserved' and k.reserved_until < now()))`;

/** Lê preço efetivo (oferta relâmpago vence o preço normal) e estoque livre de cada produto. */
async function loadProducts(db: Db, ids: string[]): Promise<Row[]> {
  if (!ids.length) return [];
  const list = sql.join(
    ids.map((id) => sql`${id}::uuid`),
    sql`, `,
  );
  return (await db.execute(sql`
    select
      p.id, g.slug as game_slug, g.title, g.cover_url,
      pl.slug as pl_slug, pl.name as pl_name, pl.family as pl_family,
      p.edition, p.type, p.preorder,
      coalesce(fs.price_cents, p.price_cents) as price,
      case
        when fs.price_cents is not null then greatest(p.price_cents, coalesce(p.old_price_cents, 0))
        else p.old_price_cents
      end as old_price,
      (select count(*)::int from key_inventory k where k.product_id = p.id and ${freeKeySql}) as stock
    from products p
    join games g on g.id = p.game_id
    join platforms pl on pl.id = p.platform_id
    left join lateral (
      select f.price_cents from flash_sales f
      where f.product_id = p.id and now() between f.starts_at and f.ends_at
      order by f.price_cents limit 1
    ) fs on true
    where p.active and p.id in (${list})
  `)) as unknown as Row[];
}

/**
 * Orçamento do carrinho, calculado só no servidor. O checkout cobra exatamente estes valores.
 * Pré-venda não exige estoque: a chave é entregue no lançamento.
 */
export function buildQuote(items: CartItem[], rows: Row[]): Quote {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const lines: QuoteLine[] = [];
  const removed: string[] = [];

  for (const item of items) {
    const r = byId.get(item.productId);
    if (!r) {
      removed.push(item.productId);
      continue;
    }
    const stock = r.preorder ? item.quantity : Number(r.stock);
    const quantity = Math.min(item.quantity, stock);
    lines.push({
      productId: r.id,
      gameSlug: r.game_slug,
      title: r.title,
      coverUrl: r.cover_url,
      platformSlug: r.pl_slug,
      platformName: r.pl_name,
      platformFamily: r.pl_family,
      edition: r.edition,
      type: r.type,
      preorder: r.preorder,
      unitPriceCents: Number(r.price),
      oldPriceCents: r.old_price === null ? null : Number(r.old_price),
      quantity,
      requested: item.quantity,
      issue: quantity === 0 ? "sem-estoque" : quantity < item.quantity ? "estoque-parcial" : null,
    });
  }

  const subtotalCents = lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
  const display = priceDisplay(Math.max(subtotalCents, 1));
  return {
    lines,
    removed,
    subtotalCents,
    pixTotalCents: applyPercentOff(subtotalCents, PIX_DISCOUNT_BP),
    installments: subtotalCents > 0 ? display.installments : { count: 1, valueCents: 0 },
    blocked: subtotalCents === 0 || lines.some((l) => l.issue !== null) || removed.length > 0,
  };
}

/** Orçamento do carrinho lendo o banco. Sem banco configurado, devolve null. */
export async function quoteCart(items: CartItem[], db?: Db): Promise<Quote | null> {
  const ids = [...new Set(items.map((i) => i.productId))];
  if (db) return buildQuote(items, await loadProducts(db, ids));
  const rows = await withDb((conn) => loadProducts(conn, ids));
  return rows === null ? null : buildQuote(items, rows);
}
