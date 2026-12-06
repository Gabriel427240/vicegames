import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { databaseUrl } from "@/lib/env";
import * as schema from "./schema";

/**
 * Conexão do servidor com o Postgres (ignora RLS). Nunca importar em componente de cliente.
 * Em serverless, `prepare: false` é exigido pelo pooler do Supabase (modo transaction).
 * A conexão é criada na primeira consulta: o build e o CI rodam sem banco.
 *
 * IMPORTANTE: o postgres.js encadeia (pipelining) consultas na mesma conexão quando todas
 * estão ocupadas, e o pooler do Supabase em modo transaction trava com isso até o timeout.
 * Por isso toda consulta passa por `withDb`, que nunca deixa mais consultas simultâneas
 * do que conexões no pool.
 */
const POOL_SIZE = 5;

type Db = ReturnType<typeof createDb>;

const globalForDb = globalThis as unknown as { db?: Db; dbSlots?: Semaphore };

function createDb(url: string) {
  const client = postgres(url, { prepare: false, max: POOL_SIZE });
  return drizzle(client, { schema, casing: "snake_case" });
}

class Semaphore {
  private queue: (() => void)[] = [];
  private free: number;
  constructor(size: number) {
    this.free = size;
  }
  async acquire(): Promise<() => void> {
    if (this.free > 0) {
      this.free--;
    } else {
      await new Promise<void>((resolve) => this.queue.push(resolve));
    }
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const next = this.queue.shift();
      if (next) next();
      else this.free++;
    };
  }
}

function getDb(): Db | null {
  if (globalForDb.db) return globalForDb.db;
  const url = databaseUrl();
  if (!url) return null;
  globalForDb.db = createDb(url);
  return globalForDb.db;
}

/**
 * Executa `run` com uma conexão garantida (sem pipelining).
 * Devolve null se DATABASE_URL não estiver configurada (CI, build sem banco).
 * Dentro de `run`, faça as consultas em sequência, não em paralelo.
 */
export async function withDb<T>(run: (db: Db) => Promise<T>): Promise<T | null> {
  const db = getDb();
  if (!db) return null;
  globalForDb.dbSlots ??= new Semaphore(POOL_SIZE);
  const release = await globalForDb.dbSlots.acquire();
  try {
    return await run(db);
  } finally {
    release();
  }
}

export { schema };
