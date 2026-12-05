import "server-only";
import { createHash } from "node:crypto";
import { sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { serverEnv } from "@/lib/env";

/**
 * Cifragem dos códigos das chaves com pgcrypto (pgp_sym_encrypt).
 * O segredo vai como parâmetro da query, nunca fica gravado no banco.
 * Toda revelação de chave deve gerar um registro em audit_logs (feito na camada de pedidos).
 */

/** Normaliza o código antes de cifrar e de calcular o hash (remove espaços, caixa alta). */
export function normalizeKeyCode(code: string): string {
  const normalized = code.trim().replace(/\s+/g, "").toUpperCase();
  if (normalized.length === 0) throw new Error("Código de chave vazio.");
  return normalized;
}

/** Hash sha256 do código normalizado: detecta duplicatas sem decifrar. */
export function hashKeyCode(code: string): string {
  return createHash("sha256").update(normalizeKeyCode(code)).digest("hex");
}

/** Expressão SQL que cifra o código (usar em INSERT de key_inventory.code_encrypted). */
export function encryptKeySql(code: string): SQL {
  const secret = serverEnv().KEYS_ENCRYPTION_SECRET;
  return sql`extensions.pgp_sym_encrypt(${normalizeKeyCode(code)}, ${secret}, 'cipher-algo=aes256')`;
}

/** Expressão SQL que decifra a coluna (usar só ao revelar ao dono do pedido). */
export function decryptKeySql(column: AnyPgColumn | SQL): SQL<string> {
  const secret = serverEnv().KEYS_ENCRYPTION_SECRET;
  return sql<string>`extensions.pgp_sym_decrypt(${column}, ${secret})`;
}
