/**
 * Seed de dados de referência (plataformas e gêneros). Idempotente: pode rodar várias vezes.
 * Uso: npm run db:seed  (lê DATABASE_URL_DIRECT ou DATABASE_URL do .env.local)
 */
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { genres, platforms } from "./schema";

type NewPlatform = typeof platforms.$inferInsert;
type NewGenre = typeof genres.$inferInsert;

const platformData: NewPlatform[] = [
  {
    slug: "ps5",
    name: "PlayStation 5",
    family: "playstation",
    color: "#0070D1",
    icon: "playstation",
  },
  {
    slug: "ps4",
    name: "PlayStation 4",
    family: "playstation",
    color: "#003791",
    icon: "playstation",
  },
  {
    slug: "psn",
    name: "PlayStation Store",
    family: "playstation",
    color: "#0070D1",
    icon: "playstation",
  },
  { slug: "xbox-series", name: "Xbox Series X|S", family: "xbox", color: "#107C10", icon: "xbox" },
  { slug: "xbox-one", name: "Xbox One", family: "xbox", color: "#107C10", icon: "xbox" },
  {
    slug: "switch",
    name: "Nintendo Switch",
    family: "nintendo",
    color: "#E60012",
    icon: "nintendo",
  },
  {
    slug: "switch-2",
    name: "Nintendo Switch 2",
    family: "nintendo",
    color: "#E60012",
    icon: "nintendo",
  },
  { slug: "steam", name: "Steam", family: "pc", color: "#1B2838", icon: "steam" },
  { slug: "epic", name: "Epic Games", family: "pc", color: "#2A2A2A", icon: "epic" },
  { slug: "battle-net", name: "Battle.net", family: "pc", color: "#148EFF", icon: "battlenet" },
  { slug: "ea-app", name: "EA app", family: "pc", color: "#FF4747", icon: "ea" },
  {
    slug: "ubisoft-connect",
    name: "Ubisoft Connect",
    family: "pc",
    color: "#0070FF",
    icon: "ubisoft",
  },
  { slug: "pc-outros", name: "PC (outras lojas)", family: "pc", color: "#FCB400", icon: "monitor" },
].map((p, i) => ({ ...p, sortOrder: i }));

const genreData: NewGenre[] = [
  ["acao", "Ação"],
  ["aventura", "Aventura"],
  ["rpg", "RPG"],
  ["tiro", "Tiro"],
  ["esportes", "Esportes"],
  ["corrida", "Corrida"],
  ["luta", "Luta"],
  ["estrategia", "Estratégia"],
  ["simulacao", "Simulação"],
  ["terror", "Terror"],
  ["plataforma", "Plataforma"],
  ["mundo-aberto", "Mundo aberto"],
  ["sobrevivencia", "Sobrevivência"],
  ["puzzle", "Puzzle"],
  ["multijogador", "Multijogador"],
  ["indie", "Indie"],
  ["familia", "Família"],
].map(([slug, name]) => ({ slug, name }));

async function main() {
  const url = process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL;
  if (!url) throw new Error("Defina DATABASE_URL_DIRECT ou DATABASE_URL no .env.local.");

  const client = postgres(url, { prepare: false, max: 1 });
  const db = drizzle(client, { casing: "snake_case" });

  try {
    await db
      .insert(platforms)
      .values(platformData)
      .onConflictDoUpdate({
        target: platforms.slug,
        set: {
          name: sql`excluded.name`,
          family: sql`excluded.family`,
          color: sql`excluded.color`,
          icon: sql`excluded.icon`,
          sortOrder: sql`excluded.sort_order`,
        },
      });

    await db
      .insert(genres)
      .values(genreData)
      .onConflictDoUpdate({ target: genres.slug, set: { name: sql`excluded.name` } });

    console.log(`Seed ok: ${platformData.length} plataformas, ${genreData.length} gêneros.`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
