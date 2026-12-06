/**
 * Chaves FALSAS de teste para os produtos de demonstração (testar carrinho, checkout e entrega).
 * Os códigos começam com "TESTE-" e têm source = 'teste-dev'. Nunca ativam nada.
 *
 * Uso:
 *   npm run db:seed:keys              garante 3 chaves livres por produto (não duplica)
 *   npm run db:seed:keys -- --limpar  remove as chaves de teste que ainda não foram vendidas
 *
 * Apagar junto com o catálogo de demonstração antes do lançamento.
 */
import { createHash, randomBytes } from "node:crypto";
import postgres from "postgres";

const SOURCE = "teste-dev";
const PER_PRODUCT = 3;

async function main() {
  const url = process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL;
  const secret = process.env.KEYS_ENCRYPTION_SECRET;
  if (!url) throw new Error("Defina DATABASE_URL_DIRECT ou DATABASE_URL no .env.local.");
  if (!secret || secret.length < 32) throw new Error("Defina KEYS_ENCRYPTION_SECRET (32+ caracteres).");
  const sql = postgres(url, { prepare: false, max: 1 });

  try {
    if (process.argv.includes("--limpar")) {
      const removed = await sql`
        delete from key_inventory k
        where k.source = ${SOURCE}
          and not exists (select 1 from order_items oi where oi.key_id = k.id)
        returning k.id`;
      console.log(`Removidas ${removed.length} chaves de teste.`);
      return;
    }

    const products = await sql<{ id: string; free: number }[]>`
      select p.id,
        (select count(*)::int from key_inventory k
          where k.product_id = p.id and k.source = ${SOURCE}
            and (k.status = 'available' or (k.status = 'reserved' and k.reserved_until < now()))) as free
      from products p
      where p.active and not p.preorder`;

    let created = 0;
    for (const p of products) {
      for (let i = p.free; i < PER_PRODUCT; i++) {
        const code = `TESTE-${randomBytes(6).toString("hex").toUpperCase().match(/.{4}/g)!.join("-")}`;
        const hash = createHash("sha256").update(code).digest("hex");
        await sql`
          insert into key_inventory (product_id, code_encrypted, code_hash, source, batch)
          values (${p.id}, extensions.pgp_sym_encrypt(${code}, ${secret}, 'cipher-algo=aes256'),
                  ${hash}, ${SOURCE}, 'seed')`;
        created++;
      }
    }
    console.log(`Chaves de teste ok: ${created} criadas, ${products.length} produtos com estoque.`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
