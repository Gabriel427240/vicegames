import { existsSync, readdirSync } from "node:fs";
/**
 * Catálogo de DEMONSTRAÇÃO para desenvolver a vitrine. Não é estoque real: não cria chaves.
 * Preços são ilustrativos. Os dois títulos em pré-venda são fictícios.
 *
 * Uso:
 *   npm run db:seed:demo            cria ou atualiza
 *   npm run db:seed:demo -- --limpar  remove tudo o que este script criou
 */
import { inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { flashSales, gameGenres, games, genres, platforms, products } from "./schema";

type DemoProduct = {
  platform: string;
  price: number;
  old?: number;
  type?: "key" | "gift_card" | "subscription";
  edition?: string;
};

type DemoGame = {
  slug: string;
  title: string;
  franchise?: string;
  release: string;
  description: string;
  genres: string[];
  products: DemoProduct[];
  preorder?: boolean;
  /** Oferta relâmpago no primeiro produto: preço em centavos. */
  flash?: number;
};

/** Capa (3:4) e arte larga em public/capas, se existirem: <slug>-capa.* e <slug>-arte.*. */
const CAPAS = existsSync("public/capas") ? readdirSync("public/capas") : [];
const imagem = (slug: string, tipo: "capa" | "arte") => {
  const file = CAPAS.find((n) => n.startsWith(`${slug}-${tipo}.`));
  return file ? `/capas/${file}` : null;
};

const DAY = 86_400_000;
const inDays = (n: number) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

const DEMO: DemoGame[] = [
  {
    slug: "ea-sports-fc-26",
    title: "EA Sports FC 26",
    franchise: "EA Sports FC",
    release: "2025-09-26",
    description: "Futebol com clubes, seleções e o modo carreira, para jogar sozinho ou online.",
    genres: ["esportes", "multijogador"],
    products: [
      { platform: "ps5", price: 29990, old: 34990, edition: "Edição Standard" },
      { platform: "ps4", price: 24990, old: 29990, edition: "Edição Standard" },
      { platform: "xbox-series", price: 29990, old: 34990, edition: "Edição Standard" },
      { platform: "steam", price: 27990, edition: "Edição Standard" },
    ],
    flash: 22990,
  },
  {
    slug: "elden-ring",
    title: "Elden Ring",
    release: "2022-02-25",
    description: "RPG de ação em mundo aberto, com chefes desafiadores e exploração livre.",
    genres: ["rpg", "acao", "mundo-aberto"],
    products: [
      { platform: "ps5", price: 19990, old: 24990 },
      { platform: "xbox-series", price: 19990, old: 24990 },
      { platform: "steam", price: 17990, old: 22990 },
    ],
  },
  {
    slug: "cyberpunk-2077",
    title: "Cyberpunk 2077",
    release: "2020-12-10",
    description: "RPG de ação em primeira pessoa numa metrópole futurista.",
    genres: ["rpg", "tiro", "mundo-aberto"],
    products: [
      { platform: "ps5", price: 9990, old: 19990 },
      { platform: "xbox-series", price: 9990, old: 19990 },
      { platform: "steam", price: 8990, old: 19990 },
    ],
  },
  {
    slug: "red-dead-redemption-2",
    title: "Red Dead Redemption 2",
    franchise: "Red Dead",
    release: "2018-10-26",
    description: "Aventura no velho oeste com história longa e mundo aberto detalhado.",
    genres: ["acao", "aventura", "mundo-aberto"],
    products: [
      { platform: "ps4", price: 8990, old: 14990 },
      { platform: "xbox-one", price: 8990, old: 14990 },
      { platform: "steam", price: 7990, old: 14990 },
    ],
  },
  {
    slug: "grand-theft-auto-v",
    title: "Grand Theft Auto V",
    franchise: "Grand Theft Auto",
    release: "2013-09-17",
    description: "Ação em mundo aberto com três protagonistas e modo online.",
    genres: ["acao", "mundo-aberto", "multijogador"],
    products: [
      { platform: "ps5", price: 7990 },
      { platform: "xbox-series", price: 7990 },
      { platform: "steam", price: 5990 },
    ],
  },
  {
    slug: "minecraft",
    title: "Minecraft",
    release: "2011-11-18",
    description: "Construa, explore e sobreviva num mundo feito de blocos.",
    genres: ["sobrevivencia", "familia", "multijogador"],
    products: [
      { platform: "switch", price: 9990 },
      { platform: "xbox-series", price: 9990 },
      { platform: "pc-outros", price: 9990 },
    ],
  },
  {
    slug: "zelda-tears-of-the-kingdom",
    title: "The Legend of Zelda: Tears of the Kingdom",
    franchise: "The Legend of Zelda",
    release: "2023-05-12",
    description: "Aventura em mundo aberto nos céus e nas terras de Hyrule.",
    genres: ["aventura", "mundo-aberto"],
    products: [{ platform: "switch", price: 34990 }],
  },
  {
    slug: "mario-kart-8-deluxe",
    title: "Mario Kart 8 Deluxe",
    franchise: "Mario Kart",
    release: "2017-04-28",
    description: "Corrida de kart para jogar com a família e os amigos.",
    genres: ["corrida", "familia", "multijogador"],
    products: [{ platform: "switch", price: 29990 }],
  },
  {
    slug: "forza-horizon-5",
    title: "Forza Horizon 5",
    franchise: "Forza",
    release: "2021-11-09",
    description: "Corrida em mundo aberto com centenas de carros.",
    genres: ["corrida", "mundo-aberto"],
    products: [
      { platform: "xbox-series", price: 14990, old: 24990 },
      { platform: "steam", price: 14990, old: 24990 },
    ],
    flash: 9990,
  },
  {
    slug: "hogwarts-legacy",
    title: "Hogwarts Legacy",
    release: "2023-02-10",
    description: "RPG de ação no mundo bruxo, com magias e exploração do castelo.",
    genres: ["rpg", "aventura", "mundo-aberto"],
    products: [
      { platform: "ps5", price: 12990, old: 24990 },
      { platform: "xbox-series", price: 12990, old: 24990 },
      { platform: "switch", price: 14990, old: 24990 },
      { platform: "steam", price: 11990, old: 22990 },
    ],
  },
  {
    slug: "baldurs-gate-3",
    title: "Baldur's Gate 3",
    release: "2023-08-03",
    description: "RPG com escolhas que mudam a história e combate por turnos.",
    genres: ["rpg", "estrategia"],
    products: [
      { platform: "ps5", price: 19990 },
      { platform: "steam", price: 19990 },
    ],
  },
  {
    slug: "resident-evil-4",
    title: "Resident Evil 4",
    franchise: "Resident Evil",
    release: "2023-03-24",
    description: "Terror e ação na nova versão do clássico.",
    genres: ["terror", "acao"],
    products: [
      { platform: "ps5", price: 9990, old: 16990 },
      { platform: "xbox-series", price: 9990, old: 16990 },
      { platform: "steam", price: 8990, old: 16990 },
    ],
  },
  {
    slug: "mortal-kombat-1",
    title: "Mortal Kombat 1",
    franchise: "Mortal Kombat",
    release: "2023-09-19",
    description: "Luta com elenco renovado e golpes finais característicos.",
    genres: ["luta", "multijogador"],
    products: [
      { platform: "ps5", price: 11990, old: 27990 },
      { platform: "xbox-series", price: 11990, old: 27990 },
      { platform: "switch", price: 11990, old: 27990 },
      { platform: "steam", price: 10990, old: 25990 },
    ],
  },
  {
    slug: "call-of-duty-black-ops-6",
    title: "Call of Duty: Black Ops 6",
    franchise: "Call of Duty",
    release: "2024-10-25",
    description: "Tiro em primeira pessoa com campanha, multijogador e zumbis.",
    genres: ["tiro", "multijogador", "acao"],
    products: [
      { platform: "ps5", price: 32990 },
      { platform: "xbox-series", price: 32990 },
      { platform: "battle-net", price: 32990 },
    ],
  },
  {
    slug: "hollow-knight",
    title: "Hollow Knight",
    release: "2017-02-24",
    description: "Plataforma e exploração num reino subterrâneo desenhado à mão.",
    genres: ["plataforma", "indie", "aventura"],
    products: [
      { platform: "switch", price: 4690 },
      { platform: "steam", price: 4690 },
    ],
  },
  {
    slug: "stardew-valley",
    title: "Stardew Valley",
    release: "2016-02-26",
    description: "Cuide de uma fazenda, faça amizades e explore as minas.",
    genres: ["simulacao", "indie", "familia"],
    products: [
      { platform: "switch", price: 2490 },
      { platform: "steam", price: 2490 },
    ],
  },
  {
    slug: "diablo-iv",
    title: "Diablo IV",
    franchise: "Diablo",
    release: "2023-06-06",
    description: "RPG de ação sombrio, com masmorras e itens para colecionar.",
    genres: ["rpg", "acao", "multijogador"],
    products: [
      { platform: "battle-net", price: 17990, old: 34990 },
      { platform: "ps5", price: 17990, old: 34990 },
      { platform: "xbox-series", price: 17990, old: 34990 },
    ],
  },
  {
    slug: "cartao-playstation-store-r-100",
    title: "Cartão PlayStation Store R$ 100",
    release: "2020-01-01",
    description: "Crédito para a PlayStation Store da conta brasileira.",
    genres: [],
    products: [{ platform: "psn", price: 10000, type: "gift_card" }],
  },
  {
    slug: "xbox-game-pass-ultimate-1-mes",
    title: "Xbox Game Pass Ultimate 1 mês",
    release: "2020-01-01",
    description: "Assinatura com catálogo de jogos para console e PC.",
    genres: [],
    products: [{ platform: "xbox-series", price: 5990, type: "subscription", edition: "1 mês" }],
  },
  {
    slug: "cartao-steam-r-50",
    title: "Cartão Steam R$ 50",
    release: "2020-01-01",
    description: "Crédito para a carteira Steam.",
    genres: [],
    products: [{ platform: "steam", price: 5000, type: "gift_card" }],
  },
  // Pré-vendas fictícias (só para demonstrar o layout de pré-venda).
  {
    slug: "demo-neon-circuit",
    title: "Neon Circuit (demonstração)",
    release: inDays(45),
    description: "Título fictício para demonstrar a pré-venda.",
    genres: ["corrida", "multijogador"],
    preorder: true,
    products: [
      { platform: "ps5", price: 24990 },
      { platform: "xbox-series", price: 24990 },
      { platform: "steam", price: 22990 },
    ],
  },
  {
    slug: "demo-starfall-saga",
    title: "Starfall Saga (demonstração)",
    release: inDays(90),
    description: "Título fictício para demonstrar a pré-venda.",
    genres: ["rpg", "aventura"],
    preorder: true,
    products: [
      { platform: "ps5", price: 29990 },
      { platform: "switch", price: 29990 },
    ],
  },
];

async function main() {
  const url = process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL;
  if (!url) throw new Error("Defina DATABASE_URL_DIRECT ou DATABASE_URL no .env.local.");
  const client = postgres(url, { prepare: false, max: 1 });
  const db = drizzle(client, { casing: "snake_case" });
  const slugs = DEMO.map((g) => g.slug);

  try {
    await db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: games.id })
        .from(games)
        .where(inArray(games.slug, slugs));
      const ids = existing.map((g) => g.id);
      if (ids.length) {
        // Produtos de demonstração só têm chaves e pedidos de TESTE: apaga tudo antes.
        const idList = sql`(${sql.join(
          ids.map((id) => sql`${id}`),
          sql`, `,
        )})`;
        await tx.execute(sql`
          with demo as (select id from products where game_id in ${idList}),
          test_orders as (
            select distinct oi.order_id as id from order_items oi where oi.product_id in (select id from demo)
          ),
          del_payments as (delete from payments where order_id in (select id from test_orders)),
          del_items as (delete from order_items where order_id in (select id from test_orders) returning order_id)
          delete from orders where id in (select id from test_orders)`);
        await tx.execute(sql`
          delete from key_inventory where product_id in (select id from products where game_id in ${idList})`);
        await tx.delete(products).where(inArray(products.gameId, ids));
        await tx.delete(gameGenres).where(inArray(gameGenres.gameId, ids));
      }

      if (process.argv.includes("--limpar")) {
        if (ids.length) await tx.delete(games).where(inArray(games.id, ids));
        console.log(`Demonstração removida: ${ids.length} jogos.`);
        return;
      }

      const platformRows = await tx
        .select({ id: platforms.id, slug: platforms.slug })
        .from(platforms);
      const genreRows = await tx.select({ id: genres.id, slug: genres.slug }).from(genres);
      const platformId = new Map(platformRows.map((p) => [p.slug, p.id]));
      const genreId = new Map(genreRows.map((g) => [g.slug, g.id]));
      if (!platformRows.length) throw new Error("Rode antes: npm run db:seed");

      let productCount = 0;
      for (const g of DEMO) {
        const [row] = await tx
          .insert(games)
          .values({
            slug: g.slug,
            title: g.title,
            franchise: g.franchise ?? null,
            releaseDate: g.release,
            description: g.description,
            coverUrl: imagem(g.slug, "capa"),
            gallery: [imagem(g.slug, "arte")].filter((u): u is string => !!u),
          })
          .onConflictDoUpdate({
            target: games.slug,
            set: {
              title: sql`excluded.title`,
              franchise: sql`excluded.franchise`,
              releaseDate: sql`excluded.release_date`,
              description: sql`excluded.description`,
              coverUrl: sql`excluded.cover_url`,
              gallery: sql`excluded.gallery`,
            },
          })
          .returning({ id: games.id });
        const gameId = row!.id;

        if (g.genres.length) {
          await tx.insert(gameGenres).values(
            g.genres.map((slug) => {
              const id = genreId.get(slug);
              if (!id) throw new Error(`Gênero desconhecido: ${slug}`);
              return { gameId, genreId: id };
            }),
          );
        }

        const inserted = await tx
          .insert(products)
          .values(
            g.products.map((p) => {
              const id = platformId.get(p.platform);
              if (!id) throw new Error(`Plataforma desconhecida: ${p.platform}`);
              return {
                gameId,
                platformId: id,
                type: p.type ?? "key",
                edition: p.edition ?? null,
                priceCents: p.price,
                oldPriceCents: p.old ?? null,
                preorder: g.preorder ?? false,
              };
            }),
          )
          .returning({ id: products.id });
        productCount += inserted.length;

        if (g.flash) {
          const now = Date.now();
          await tx.insert(flashSales).values({
            productId: inserted[0]!.id,
            priceCents: g.flash,
            startsAt: new Date(now - 3_600_000),
            endsAt: new Date(now + 20 * 3_600_000),
          });
        }
      }
      console.log(`Demonstração ok: ${DEMO.length} jogos, ${productCount} produtos.`);
    });
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
