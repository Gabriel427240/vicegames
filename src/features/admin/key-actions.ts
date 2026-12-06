"use server";

import { sql } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { withDb } from "@/db";
import { encryptKeySql, hashKeyCode, normalizeKeyCode } from "@/lib/crypto/keys";
import { notifyOrderPaid } from "@/features/orders/notify";
import { deliverWaiting } from "@/features/orders/service";
import { assertAdmin, logAdmin } from "./guard";

const schema = z.object({
  productId: z.uuid(),
  codes: z.string().max(200_000),
  source: z.string().trim().min(2).max(80),
  batch: z.string().trim().max(80).optional(),
});

export type ImportResult = {
  ok: boolean;
  message: string;
  added?: number;
  duplicates?: number;
  delivered?: number;
};

/** Importa chaves coladas (uma por linha), cifradas, sem duplicar. Entrega pedidos que aguardavam. */
export async function importKeys(
  _prev: ImportResult | null,
  form: FormData,
): Promise<ImportResult> {
  const admin = await assertAdmin();
  const parsed = schema.safeParse({
    productId: form.get("productId"),
    codes: form.get("codes"),
    source: form.get("source"),
    batch: form.get("batch") || undefined,
  });
  if (!parsed.success)
    return { ok: false, message: "Preencha o fornecedor e cole ao menos uma chave." };

  const lines = parsed.data.codes
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return { ok: false, message: "Cole ao menos uma chave (uma por linha)." };
  if (lines.length > 2000) return { ok: false, message: "Máximo de 2.000 chaves por importação." };

  // Remove repetidas dentro da própria colagem.
  const unique = new Map<string, string>();
  for (const l of lines) {
    try {
      unique.set(hashKeyCode(l), normalizeKeyCode(l));
    } catch {
      /* linha vazia depois de normalizar: ignora */
    }
  }

  const added = await withDb((db) =>
    db.transaction(async (tx) => {
      const [product] = (await tx.execute(
        sql`select id from products where id = ${parsed.data.productId}`,
      )) as unknown as {
        id: string;
      }[];
      if (!product) return -1;
      let count = 0;
      for (const [hash, code] of unique) {
        const r = (await tx.execute(sql`
          insert into key_inventory (product_id, code_encrypted, code_hash, source, batch)
          values (${parsed.data.productId}, ${encryptKeySql(code)}, ${hash}, ${parsed.data.source}, ${parsed.data.batch ?? null})
          on conflict (code_hash) do nothing
          returning id`)) as unknown as { id: string }[];
        count += r.length;
      }
      return count;
    }),
  );
  if (added === null) return { ok: false, message: "Banco de dados indisponível." };
  if (added === -1) return { ok: false, message: "Produto não encontrado." };

  const duplicates = lines.length - added;
  const changed = await deliverWaiting({ productId: parsed.data.productId });
  for (const c of changed) await notifyOrderPaid(c.orderId, c.result, "chave");

  await logAdmin(admin.id, "keys.import", "product", parsed.data.productId, {
    added,
    duplicates,
    delivered: changed.length,
    source: parsed.data.source,
    batch: parsed.data.batch ?? null,
  });
  revalidateTag("catalog");
  revalidatePath(`/admin/chaves/${parsed.data.productId}`);

  return {
    ok: added > 0,
    message:
      added > 0
        ? `${added} chave(s) importada(s).${duplicates ? ` ${duplicates} ignorada(s) (repetidas ou já cadastradas).` : ""}${changed.length ? ` ${changed.length} pedido(s) que aguardavam foram entregues.` : ""}`
        : "Nenhuma chave nova: todas já estavam cadastradas.",
    added,
    duplicates,
    delivered: changed.length,
  };
}

/** Revoga chaves disponíveis (ex.: fornecedor avisou que o lote é inválido). */
export async function revokeKeys(
  _prev: ImportResult | null,
  form: FormData,
): Promise<ImportResult> {
  const admin = await assertAdmin();
  const productId = z.uuid().safeParse(form.get("productId"));
  const codes = String(form.get("codes") ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 2000);
  if (!productId.success || !codes.length)
    return { ok: false, message: "Cole as chaves a revogar." };
  const hashes = codes.map(hashKeyCode);
  const r = await withDb((db) =>
    db.execute(sql`
      update key_inventory set status = 'revoked'
      where product_id = ${productId.data} and status = 'available'
        and code_hash in (${sql.join(
          hashes.map((h) => sql`${h}`),
          sql`, `,
        )})
      returning id`),
  );
  const n = (r as unknown as unknown[] | null)?.length ?? 0;
  await logAdmin(admin.id, "keys.revoke", "product", productId.data, { revoked: n });
  revalidateTag("catalog");
  revalidatePath(`/admin/chaves/${productId.data}`);
  return {
    ok: n > 0,
    message: n ? `${n} chave(s) revogada(s).` : "Nenhuma chave disponível correspondente.",
  };
}
