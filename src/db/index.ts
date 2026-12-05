import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { serverEnv } from "@/lib/env";
import * as schema from "./schema";

/**
 * Conexão do servidor com o Postgres (ignora RLS). Nunca importar em componente de cliente.
 * Em serverless, `prepare: false` é exigido pelo pooler do Supabase (modo transaction).
 */
const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

const client = globalForDb.pg ?? postgres(serverEnv().DATABASE_URL, { prepare: false, max: 5 });

if (process.env.NODE_ENV !== "production") globalForDb.pg = client;

export const db = drizzle(client, { schema, casing: "snake_case" });
export { schema };
