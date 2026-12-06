"use server";

import { sql } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { withDb } from "@/db";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseBRL } from "@/lib/utils/money";
import { assertAdmin, logAdmin } from "./guard";

export type FormState = { ok: boolean; message: string; fields?: Record<string, string> } | null;

/** "Baldur's Gate 3: Edição!" -> "baldurs-gate-3-edicao" */
function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

const optionalUrl = z
  .string()
  .trim()
  .transform((v) => v || null)
  .refine((v) => v === null || v.startsWith("/") || /^https:\/\//.test(v), "URL inválida");

const gameSchema = z.object({
  id: z.uuid().optional(),
  title: z.string().trim().min(2, "Título muito curto").max(200),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(5000).optional(),
  franchise: z.string().trim().max(120).optional(),
  releaseDate: z
    .string()
    .trim()
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Data inválida")
    .optional(),
  ageRating: z.enum(["", "L", "10", "12", "14", "16", "18"]).optional(),
  trailerUrl: optionalUrl,
  coverUrl: optionalUrl,
  artUrl: optionalUrl,
  genres: z.array(z.string().max(40)).max(10),
});

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

/** Envia a imagem ao bucket "capas" e devolve a URL pública. */
async function uploadImage(file: File, slug: string, kind: "capa" | "arte"): Promise<string> {
  const ext = IMAGE_TYPES[file.type];
  if (!ext) throw new UserError("Imagem deve ser JPG, PNG, WebP ou AVIF.");
  if (file.size > 3 * 1024 * 1024) throw new UserError("Imagem com mais de 3 MB.");
  const path = `${slug}/${kind}-${Date.now()}.${ext}`;
  const storage = createAdminClient().storage.from("capas");
  const { error } = await storage.upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(`Falha no upload: ${error.message}`);
  return storage.getPublicUrl(path).data.publicUrl;
}

class UserError extends Error {}

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

export async function saveGame(_prev: FormState, form: FormData): Promise<FormState> {
  const admin = await assertAdmin();
  const parsed = gameSchema.safeParse({
    id: text(form, "id") || undefined,
    title: text(form, "title"),
    slug: text(form, "slug") || undefined,
    description: text(form, "description") || undefined,
    franchise: text(form, "franchise") || undefined,
    releaseDate: text(form, "releaseDate") || undefined,
    ageRating: text(form, "ageRating") || undefined,
    trailerUrl: text(form, "trailerUrl"),
    coverUrl: text(form, "coverUrl"),
    artUrl: text(form, "artUrl"),
    genres: form.getAll("genres").map(String),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: issue ? `${issue.path.join(".")}: ${issue.message}` : "Dados inválidos." };
  }
  const g = parsed.data;
  const slug = slugify(g.slug || g.title);
  if (!slug) return { ok: false, message: "Não foi possível gerar o endereço (slug)." };

  let coverUrl = g.coverUrl;
  let artUrl = g.artUrl;
  try {
    const cover = form.get("coverFile");
    const art = form.get("artFile");
    if (cover instanceof File && cover.size > 0) coverUrl = await uploadImage(cover, slug, "capa");
    if (art instanceof File && art.size > 0) artUrl = await uploadImage(art, slug, "arte");
  } catch (err) {
    if (err instanceof UserError) return { ok: false, message: err.message };
    console.error("[admin] upload:", err);
    return { ok: false, message: "Falha ao enviar a imagem. Tente de novo." };
  }

  let savedId: string;
  try {
    const result = await withDb((db) =>
      db.transaction(async (tx) => {
        const values = sql`${slug}, ${g.title}, ${g.description ?? null}, ${g.franchise ?? null},
          ${g.releaseDate || null}::date, ${coverUrl}, ${JSON.stringify(artUrl ? [artUrl] : [])}::jsonb,
          ${g.trailerUrl}, ${g.ageRating || null}`;
        const [row] = (await tx.execute(
          g.id
            ? sql`update games set (slug, title, description, franchise, release_date, cover_url, gallery, trailer_url, age_rating, updated_at)
                  = (${values}, now()) where id = ${g.id} returning id`
            : sql`insert into games (slug, title, description, franchise, release_date, cover_url, gallery, trailer_url, age_rating)
                  values (${values}) returning id`,
        )) as unknown as { id: string }[];
        if (!row) throw new UserError("Jogo não encontrado.");
        await tx.execute(sql`delete from game_genres where game_id = ${row.id}`);
        if (g.genres.length) {
          await tx.execute(sql`
            insert into game_genres (game_id, genre_id)
            select ${row.id}, id from genres where slug in (${sql.join(g.genres.map((s) => sql`${s}`), sql`, `)})`);
        }
        return row.id;
      }),
    );
    if (!result) return { ok: false, message: "Banco de dados indisponível." };
    savedId = result;
  } catch (err) {
    if (err instanceof UserError) return { ok: false, message: err.message };
    if (String(err).includes("games_slug_unique") || String(err).includes("duplicate key")) {
      return { ok: false, message: `Já existe um jogo com o endereço "${slug}". Mude o título ou o slug.` };
    }
    console.error("[admin] salvar jogo:", err);
    return { ok: false, message: "Erro ao salvar o jogo." };
  }

  await logAdmin(admin.id, g.id ? "game.update" : "game.create", "game", savedId, { slug, title: g.title });
  revalidateTag("catalog");
  if (!g.id) redirect(`/admin/jogos/${savedId}`);
  revalidatePath(`/admin/jogos/${savedId}`);
  return { ok: true, message: "Jogo salvo. A loja já mostra a versão nova." };
}

const productSchema = z.object({
  id: z.uuid().optional(),
  gameId: z.uuid(),
  platformId: z.coerce.number().int().positive(),
  type: z.enum(["key", "gift_card", "subscription"]),
  region: z.string().trim().min(2).max(20),
  edition: z.string().trim().max(120).optional(),
  price: z.string(),
  oldPrice: z.string().optional(),
  active: z.boolean(),
  preorder: z.boolean(),
});

export async function saveProduct(_prev: FormState, form: FormData): Promise<FormState> {
  const admin = await assertAdmin();
  const parsed = productSchema.safeParse({
    id: text(form, "id") || undefined,
    gameId: text(form, "gameId"),
    platformId: text(form, "platformId"),
    type: text(form, "type"),
    region: text(form, "region") || "BR",
    edition: text(form, "edition") || undefined,
    price: text(form, "price"),
    oldPrice: text(form, "oldPrice") || undefined,
    active: form.get("active") === "on",
    preorder: form.get("preorder") === "on",
  });
  if (!parsed.success) return { ok: false, message: "Confira plataforma, tipo e preço." };
  const p = parsed.data;
  const price = parseBRL(p.price);
  const oldPrice = p.oldPrice ? parseBRL(p.oldPrice) : null;
  if (!price || price <= 0) return { ok: false, message: "Preço inválido. Use o formato 199,90." };
  if (p.oldPrice && oldPrice === null) return { ok: false, message: "Preço \"de\" inválido." };
  if (oldPrice !== null && oldPrice <= price) {
    return { ok: false, message: "O preço \"de\" precisa ser maior que o preço atual (ou fique vazio)." };
  }

  const values = sql`${p.gameId}, ${p.platformId}, ${p.type}, ${p.region}, ${p.edition ?? null}, ${price}, ${oldPrice}, ${p.active}, ${p.preorder}`;
  const rows = await withDb((db) =>
    db.execute(
      p.id
        ? sql`update products set (game_id, platform_id, type, region, edition, price_cents, old_price_cents, active, preorder, updated_at)
              = (${values}, now()) where id = ${p.id} returning id`
        : sql`insert into products (game_id, platform_id, type, region, edition, price_cents, old_price_cents, active, preorder)
              values (${values}) returning id`,
    ),
  );
  const row = (rows as unknown as { id: string }[] | null)?.[0];
  if (!row) return { ok: false, message: "Não foi possível salvar o produto." };

  await logAdmin(admin.id, p.id ? "product.update" : "product.create", "product", row.id, {
    price,
    oldPrice,
    active: p.active,
  });
  revalidateTag("catalog");
  revalidatePath(`/admin/jogos/${p.gameId}`);
  return { ok: true, message: p.id ? "Produto atualizado." : "Produto criado. Importe as chaves para começar a vender." };
}
