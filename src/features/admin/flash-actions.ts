"use server";

import { sql } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { withDb } from "@/db";
import { fromBrasiliaInput } from "@/lib/utils/datetime";
import { parseBRL } from "@/lib/utils/money";
import type { FormState } from "./catalog-actions";
import { assertAdmin, logAdmin } from "./guard";

const flashSchema = z.object({
  productId: z.uuid("Escolha o produto."),
  price: z.string().trim().min(1, "Informe o preço da oferta."),
  startsAt: z.string().trim(),
  endsAt: z.string().trim().min(1, "Informe quando a oferta termina."),
});

/** Cria uma oferta relâmpago: preço menor por um período, com contagem regressiva na loja. */
export async function createFlashSale(_prev: FormState, form: FormData): Promise<FormState> {
  const admin = await assertAdmin();
  const parsed = flashSchema.safeParse({
    productId: form.get("productId"),
    price: String(form.get("price") ?? ""),
    startsAt: String(form.get("startsAt") ?? ""),
    endsAt: String(form.get("endsAt") ?? ""),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const f = parsed.data;

  const price = parseBRL(f.price);
  if (!price || price <= 0) return { ok: false, message: "Preço da oferta inválido." };
  // Vazio = agora, pelo relógio do banco (o mesmo que a loja usa para mostrar a oferta).
  const starts = f.startsAt ? fromBrasiliaInput(f.startsAt) : new Date();
  const startsSql = f.startsAt ? sql`${starts?.toISOString() ?? null}::timestamptz` : sql`now()`;
  const ends = fromBrasiliaInput(f.endsAt);
  if (!starts || !ends) return { ok: false, message: "Data inválida." };
  if (ends <= starts) return { ok: false, message: "O fim precisa ser depois do início." };
  if (ends <= new Date()) return { ok: false, message: "O fim precisa estar no futuro." };
  if (ends.getTime() - starts.getTime() > 31 * 24 * 3600_000) {
    return { ok: false, message: "Oferta relâmpago dura no máximo 31 dias. Para algo maior, mude o preço do produto." };
  }

  const result = await withDb(async (db) => {
    const [product] = (await db.execute(sql`
      select p.price_cents, g.title from products p join games g on g.id = p.game_id where p.id = ${f.productId}`)) as unknown as {
      price_cents: number;
      title: string;
    }[];
    if (!product) return { ok: false as const, message: "Produto não encontrado." };
    if (price >= Number(product.price_cents)) {
      return { ok: false as const, message: "O preço da oferta precisa ser menor que o preço atual do produto." };
    }
    const [clash] = (await db.execute(sql`
      select id from flash_sales
      where product_id = ${f.productId} and starts_at < ${ends.toISOString()} and ends_at > ${startsSql}
      limit 1`)) as unknown as { id: string }[];
    if (clash) return { ok: false as const, message: "Já existe uma oferta deste produto nesse período. Encerre a outra antes." };
    const [row] = (await db.execute(sql`
      insert into flash_sales (product_id, price_cents, starts_at, ends_at)
      values (${f.productId}, ${price}, ${startsSql}, ${ends.toISOString()})
      returning id`)) as unknown as { id: string }[];
    return { ok: true as const, id: row!.id, title: product.title };
  });
  if (!result) return { ok: false, message: "Banco de dados indisponível." };
  if (!result.ok) return result;

  await logAdmin(admin.id, "flash_sale.create", "flash_sale", result.id, {
    productId: f.productId,
    price,
    startsAt: f.startsAt ? starts.toISOString() : "agora",
    endsAt: ends.toISOString(),
  });
  revalidateTag("catalog");
  revalidatePath("/admin/ofertas");
  return { ok: true, message: `Oferta de ${result.title} criada.` };
}

/** Encerra agora (se já começou) ou apaga (se ainda não começou ou já acabou). */
export async function endFlashSale(id: string): Promise<{ ok: boolean; message: string }> {
  const admin = await assertAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Oferta inválida." };
  const rows = await withDb(async (db) => {
    const ended = (await db.execute(sql`
      update flash_sales set ends_at = now()
      where id = ${id} and starts_at < now() and ends_at > now() returning id`)) as unknown as { id: string }[];
    if (ended.length) return "encerrada";
    const deleted = (await db.execute(sql`delete from flash_sales where id = ${id} returning id`)) as unknown as { id: string }[];
    return deleted.length ? "apagada" : null;
  });
  if (!rows) return { ok: false, message: "Oferta não encontrada." };
  await logAdmin(admin.id, rows === "encerrada" ? "flash_sale.end" : "flash_sale.delete", "flash_sale", id);
  revalidateTag("catalog");
  revalidatePath("/admin/ofertas");
  return { ok: true, message: rows === "encerrada" ? "Oferta encerrada." : "Oferta apagada." };
}
