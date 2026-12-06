import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { withDb } from "@/db";
import type {
  CatalogFilters,
  CatalogPage,
  GameCardData,
  GameDetail,
  Genre,
  PlatformFamily,
  PlatformRef,
  ProductOffer,
} from "./types";

/**
 * Leitura do catálogo (só servidor). Toda consulta:
 * - usa cache de 5 min com a tag "catalog" (o admin invalida na Fase 3);
 * - devolve vazio, sem quebrar a página, se o banco não estiver configurado ou falhar.
 */

export const PAGE_SIZE = 24;
const REVALIDATE = 300;
const FAMILIES: PlatformFamily[] = ["playstation", "xbox", "nintendo", "pc"];

export function isFamily(value: string): value is PlatformFamily {
  return (FAMILIES as string[]).includes(value);
}

type Db = Parameters<Parameters<typeof withDb>[0]>[0];

/** Roda a consulta com conexão garantida; sem banco ou com erro, devolve o fallback. */
async function safe<T>(label: string, fallback: T, run: (db: Db) => Promise<T>): Promise<T> {
  try {
    return (await withDb(run)) ?? fallback;
  } catch (err) {
    console.error(`[catalog] ${label}:`, err);
    return fallback;
  }
}

function cached<A extends unknown[], R>(key: string, fn: (...args: A) => Promise<R>) {
  return unstable_cache(fn, ["catalog", key], { revalidate: REVALIDATE, tags: ["catalog"] });
}

// ---------------------------------------------------------------------------
// Ofertas: um produto ativo com o preço efetivo (oferta relâmpago vence o preço normal)
// ---------------------------------------------------------------------------

function offersCte(platformFilter: SQL) {
  return sql`
    offers as (
      select
        p.id, p.game_id, p.preorder,
        coalesce(fs.price_cents, p.price_cents) as price,
        case
          when fs.price_cents is not null then greatest(p.price_cents, coalesce(p.old_price_cents, 0))
          else p.old_price_cents
        end as old_price,
        fs.ends_at as flash_ends,
        pl.slug as pl_slug, pl.name as pl_name, pl.family as pl_family, pl.sort_order as pl_sort
      from products p
      join platforms pl on pl.id = p.platform_id
      left join lateral (
        select f.price_cents, f.ends_at
        from flash_sales f
        where f.product_id = p.id and now() between f.starts_at and f.ends_at
        order by f.price_cents
        limit 1
      ) fs on true
      where p.active ${platformFilter}
    )`;
}

type CardRow = {
  slug: string;
  title: string;
  cover_url: string | null;
  art_url: string | null;
  release_date: string | null;
  price: number;
  old_price: number | null;
  preorder: boolean;
  flash_ends: string | null;
  platforms: { slug: string; name: string; family: PlatformFamily; sort: number }[];
  total?: number;
};

function toCard(r: CardRow): GameCardData {
  return {
    slug: r.slug,
    title: r.title,
    coverUrl: r.cover_url,
    artUrl: r.art_url,
    releaseDate: r.release_date,
    priceCents: Number(r.price),
    oldPriceCents: r.old_price === null ? null : Number(r.old_price),
    preorder: r.preorder,
    flashEndsAt: r.flash_ends,
    platforms: r.platforms
      .map((p) => ({ slug: p.slug, name: p.name, family: p.family, sortOrder: p.sort }))
      .sort((a, b) => a.sortOrder - b.sortOrder),
  };
}

const cardSelect = sql`
  g.slug, g.title, g.cover_url, g.gallery->>0 as art_url,
  g.release_date::text as release_date,
  min(o.price) as price,
  (array_agg(o.old_price order by o.price))[1] as old_price,
  bool_or(o.preorder) as preorder,
  to_json(min(o.flash_ends)) #>> '{}' as flash_ends,
  json_agg(distinct jsonb_build_object('slug', o.pl_slug, 'name', o.pl_name, 'family', o.pl_family, 'sort', o.pl_sort)) as platforms`;

function platformWhere(plataforma?: string): SQL {
  if (!plataforma) return sql``;
  return isFamily(plataforma)
    ? sql`and pl.family = ${plataforma}`
    : sql`and pl.slug = ${plataforma}`;
}

function orderBy(ordem: CatalogFilters["ordem"], preVenda?: boolean): SQL {
  switch (ordem) {
    case "menor-preco":
      return sql`price asc, g.title asc`;
    case "maior-preco":
      return sql`price desc, g.title asc`;
    case "desconto":
      return sql`coalesce(1 - min(o.price)::float / nullif((array_agg(o.old_price order by o.price))[1], 0), 0) desc, g.title asc`;
    case "lancamento":
      // Em pré-venda, o lançamento mais próximo vem primeiro.
      return preVenda
        ? sql`g.release_date asc nulls last, g.title asc`
        : sql`g.release_date desc nulls last, g.title asc`;
    default:
      // Destaque: oferta relâmpago primeiro, depois jogos em mais plataformas, depois os mais novos.
      return sql`min(o.flash_ends) asc nulls last, count(distinct o.pl_slug) desc, g.release_date desc nulls last, g.title asc`;
  }
}

async function queryCatalog(filters: CatalogFilters): Promise<CatalogPage> {
  const page = Math.max(1, filters.pagina ?? 1);
  const empty: CatalogPage = { items: [], total: 0, page, pageSize: PAGE_SIZE };

  return safe("listGames", empty, async (db) => {
    const where: SQL[] = [];
    if (filters.genero) {
      where.push(sql`exists (
        select 1 from game_genres gg join genres ge on ge.id = gg.genre_id
        where gg.game_id = g.id and ge.slug = ${filters.genero})`);
    }
    if (filters.q) {
      const like = `%${filters.q.replace(/[\\%_]/g, "\\$&")}%`;
      where.push(sql`(
        to_tsvector('portuguese', g.title || ' ' || coalesce(g.franchise, '')) @@ plainto_tsquery('portuguese', ${filters.q})
        or g.title ilike ${like} or g.franchise ilike ${like})`);
    }

    const having: SQL[] = [];
    if (filters.ofertas) having.push(sql`(array_agg(o.old_price order by o.price))[1] is not null`);
    if (filters.preVenda) having.push(sql`bool_or(o.preorder)`);
    if (filters.precoMax) having.push(sql`min(o.price) <= ${filters.precoMax}`);

    const rows = (await db.execute(sql`
      with ${offersCte(platformWhere(filters.plataforma))}
      select ${cardSelect}, count(*) over() as total
      from games g
      join offers o on o.game_id = g.id
      ${where.length ? sql`where ${sql.join(where, sql` and `)}` : sql``}
      group by g.id
      ${having.length ? sql`having ${sql.join(having, sql` and `)}` : sql``}
      order by ${orderBy(filters.ordem, filters.preVenda)}
      limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}
    `)) as unknown as CardRow[];

    return {
      items: rows.map(toCard),
      total: rows.length ? Number(rows[0]!.total) : 0,
      page,
      pageSize: PAGE_SIZE,
    };
  });
}

export const listGames = cached("listGames", queryCatalog);

/** Uma vitrine curta (sem paginação). */
export async function shelf(filters: CatalogFilters, limit = 8): Promise<GameCardData[]> {
  const { items } = await listGames({ ...filters, pagina: 1 });
  return items.slice(0, limit);
}

// ---------------------------------------------------------------------------
// Referências
// ---------------------------------------------------------------------------

export const getPlatforms = cached("platforms", async (): Promise<PlatformRef[]> => {
  return safe("platforms", [], async (db) => {
    const rows = (await db.execute(sql`
      select slug, name, family, sort_order from platforms order by sort_order
    `)) as unknown as { slug: string; name: string; family: PlatformFamily; sort_order: number }[];
    return rows.map((r) => ({
      slug: r.slug,
      name: r.name,
      family: r.family,
      sortOrder: r.sort_order,
    }));
  });
});

/** Gêneros que têm ao menos um jogo à venda. */
export const getGenres = cached("genres", async (): Promise<Genre[]> => {
  return safe("genres", [], async (db) => {
    return (await db.execute(sql`
      select ge.slug, ge.name from genres ge
      where exists (
        select 1 from game_genres gg join products p on p.game_id = gg.game_id and p.active
        where gg.genre_id = ge.id)
      order by ge.name
    `)) as unknown as Genre[];
  });
});

// ---------------------------------------------------------------------------
// Produto
// ---------------------------------------------------------------------------

export const getGame = cached("game", async (slug: string): Promise<GameDetail | null> => {
  return safe("game", null, async (db) => {
    const [game] = (await db.execute(sql`
      select g.id, g.slug, g.title, g.description, g.franchise, g.release_date::text as release_date,
             g.cover_url, g.gallery, g.trailer_url, g.age_rating,
             coalesce((
               select json_agg(json_build_object('slug', ge.slug, 'name', ge.name) order by ge.name)
               from game_genres gg join genres ge on ge.id = gg.genre_id where gg.game_id = g.id
             ), '[]') as genres
      from games g where g.slug = ${slug}
    `)) as unknown as (Omit<
      GameDetail,
      "offers" | "releaseDate" | "coverUrl" | "trailerUrl" | "ageRating"
    > & {
      id: string;
      release_date: string | null;
      cover_url: string | null;
      trailer_url: string | null;
      age_rating: string | null;
    })[];
    if (!game) return null;

    const offers = (await db.execute(sql`
      with ${offersCte(sql`and p.game_id = ${game.id}`)}
      select o.id, o.price, o.old_price, o.preorder, to_json(o.flash_ends) #>> '{}' as flash_ends,
             o.pl_slug, o.pl_name, o.pl_family, o.pl_sort,
             p.type, p.region, p.edition,
             (select count(*)::int from key_inventory k where k.product_id = o.id
                and (k.status = 'available' or (k.status = 'reserved' and k.reserved_until < now()))) as stock
      from offers o join products p on p.id = o.id
      order by o.pl_sort, o.price
    `)) as unknown as {
      id: string;
      price: number;
      old_price: number | null;
      preorder: boolean;
      flash_ends: string | null;
      pl_slug: string;
      pl_name: string;
      pl_family: PlatformFamily;
      pl_sort: number;
      type: ProductOffer["type"];
      region: string;
      edition: string | null;
      stock: number;
    }[];

    return {
      slug: game.slug,
      title: game.title,
      description: game.description,
      franchise: game.franchise,
      releaseDate: game.release_date,
      coverUrl: game.cover_url,
      gallery: game.gallery ?? [],
      trailerUrl: game.trailer_url,
      ageRating: game.age_rating,
      genres: game.genres,
      offers: offers.map((o) => ({
        id: o.id,
        platform: { slug: o.pl_slug, name: o.pl_name, family: o.pl_family, sortOrder: o.pl_sort },
        type: o.type,
        region: o.region,
        edition: o.edition,
        priceCents: Number(o.price),
        oldPriceCents: o.old_price === null ? null : Number(o.old_price),
        preorder: o.preorder,
        flashEndsAt: o.flash_ends,
        inStock: o.preorder || Number(o.stock) > 0,
      })),
    };
  });
});

/** Jogos que compartilham gênero com o jogo dado. */
export const getRelated = cached("related", async (slug: string): Promise<GameCardData[]> => {
  return safe("related", [], async (db) => {
    const rows = (await db.execute(sql`
      with ${offersCte(sql``)}
      select ${cardSelect}
      from games g
      join offers o on o.game_id = g.id
      where g.slug <> ${slug} and exists (
        select 1 from game_genres a
        join game_genres b on b.genre_id = a.genre_id
        join games src on src.id = b.game_id and src.slug = ${slug}
        where a.game_id = g.id)
      group by g.id
      order by count(distinct o.pl_slug) desc, g.title
      limit 4
    `)) as unknown as CardRow[];
    return rows.map(toCard);
  });
});

// ---------------------------------------------------------------------------
// Busca (autocomplete)
// ---------------------------------------------------------------------------

export type Suggestion = { slug: string; title: string; priceCents: number };

export const suggest = cached("suggest", async (q: string): Promise<Suggestion[]> => {
  const term = q.trim().slice(0, 60);
  if (term.length < 2) return [];
  const { items } = await queryCatalog({ q: term, pagina: 1 });
  return items.slice(0, 6).map((g) => ({ slug: g.slug, title: g.title, priceCents: g.priceCents }));
});
