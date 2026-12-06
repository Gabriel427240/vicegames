import { sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { withDb } from "@/db";
import { GameForm } from "@/features/admin/components/game-form";
import { ProductForm } from "@/features/admin/components/product-form";
import { AdminTitle, Card } from "@/features/admin/ui";
import { centsToInput } from "@/lib/utils/money";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export default async function EditarJogo({ params }: { params: Params }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const data = await withDb(async (db) => {
    const [game] = (await db.execute(sql`
      select g.*, g.release_date::text as release, g.gallery->>0 as art_url,
        coalesce((select array_agg(ge.slug) from game_genres gg join genres ge on ge.id = gg.genre_id where gg.game_id = g.id), '{}') as genre_slugs
      from games g where g.id = ${id}`)) as unknown as {
      id: string;
      slug: string;
      title: string;
      description: string | null;
      franchise: string | null;
      release: string | null;
      age_rating: string | null;
      trailer_url: string | null;
      cover_url: string | null;
      art_url: string | null;
      genre_slugs: string[];
    }[];
    if (!game) return null;
    const products = (await db.execute(sql`
      select p.*, (select count(*)::int from key_inventory k where k.product_id = p.id and k.status = 'available') as stock
      from products p join platforms pl on pl.id = p.platform_id
      where p.game_id = ${id} order by pl.sort_order, p.price_cents`)) as unknown as {
      id: string;
      platform_id: number;
      type: "key" | "gift_card" | "subscription";
      region: string;
      edition: string | null;
      price_cents: number;
      old_price_cents: number | null;
      active: boolean;
      preorder: boolean;
      stock: number;
    }[];
    const genres = (await db.execute(sql`select slug, name from genres order by name`)) as unknown as {
      slug: string;
      name: string;
    }[];
    const platforms = (await db.execute(sql`select id, name from platforms order by sort_order`)) as unknown as {
      id: number;
      name: string;
    }[];
    return { game, products, genres, platforms };
  });
  if (!data) notFound();
  const { game, products, genres, platforms } = data;

  return (
    <>
      <Link href="/admin/jogos" className="text-sm text-muted hover:text-foreground">
        ← Jogos
      </Link>
      <AdminTitle title={game.title}>
        <Link href={`/jogo/${game.slug}`} target="_blank" className="text-sm text-muted hover:text-foreground">
          Ver na loja ↗
        </Link>
      </AdminTitle>

      <section aria-labelledby="produtos" className="mb-8">
        <h2 id="produtos" className="mb-1 font-display-heavy text-2xl">
          Plataformas e preços
        </h2>
        <p className="mb-3 text-sm text-muted">
          Cada linha é um produto vendável. Para tirar da loja, desmarque &quot;Ativo&quot; (produtos com pedidos não são apagados).
        </p>
        <div className="flex flex-col gap-3">
          {products.map((p) => (
            <ProductForm
              key={p.id}
              gameId={game.id}
              platforms={platforms}
              product={{
                id: p.id,
                platformId: p.platform_id,
                type: p.type,
                region: p.region,
                edition: p.edition ?? "",
                price: centsToInput(Number(p.price_cents)),
                oldPrice: centsToInput(p.old_price_cents === null ? null : Number(p.old_price_cents)),
                active: p.active,
                preorder: p.preorder,
                stock: p.stock,
              }}
            />
          ))}
          <p className="mt-2 text-sm font-semibold">Adicionar plataforma</p>
          <ProductForm
            key="novo"
            gameId={game.id}
            platforms={platforms}
            product={{ platformId: "", type: "key", region: "BR", edition: "", price: "", oldPrice: "", active: true, preorder: false }}
          />
        </div>
      </section>

      <section aria-labelledby="dados">
        <h2 id="dados" className="mb-3 font-display-heavy text-2xl">
          Dados do jogo
        </h2>
        <Card>
          <GameForm
            genres={genres}
            game={{
              id: game.id,
              title: game.title,
              slug: game.slug,
              description: game.description ?? "",
              franchise: game.franchise ?? "",
              releaseDate: game.release ?? "",
              ageRating: game.age_rating ?? "",
              trailerUrl: game.trailer_url ?? "",
              coverUrl: game.cover_url ?? "",
              artUrl: game.art_url ?? "",
              genres: game.genre_slugs ?? [],
            }}
          />
        </Card>
      </section>
    </>
  );
}
