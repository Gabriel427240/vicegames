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
/**
 * Tempo máximo de um withDb. Uma consulta presa (conexão parada no pooler) segurava a vaga
 * para sempre e travava todas as outras do servidor: passado o limite, o pool é descartado
 * e recriado, e a requisição recebe erro em vez de esperar sem fim.
 */
const QUERY_TIMEOUT_MS = 25_000;

type Db = ReturnType<typeof createDb>["db"];
type Client = ReturnType<typeof postgres>;

const globalForDb = globalThis as unknown as { db?: Db; client?: Client; dbSlots?: Semaphore };

function createDb(url: string) {
  const client = postgres(url, {
    prepare: false,
    max: POOL_SIZE,
    connect_timeout: 10,
    // Fecha conexões ociosas e recicla as antigas (o pooler derruba conexões paradas).
    idle_timeout: 20,
    max_lifetime: 60 * 10,
  });
  return { client, db: drizzle(client, { schema, casing: "snake_case" }) };
}

/** Descarta o pool atual (conexões presas incluídas); a próxima consulta cria outro. */
function resetPool() {
  const stale = globalForDb.client;
  globalForDb.db = undefined;
  globalForDb.client = undefined;
  globalForDb.dbSlots = new Semaphore(POOL_SIZE);
  void stale?.end({ timeout: 0 }).catch(() => {});
}

export class DbTimeoutError extends Error {
  constructor() {
    super("O banco de dados demorou demais para responder.");
  }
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
  const created = createDb(url);
  globalForDb.db = created.db;
  globalForDb.client = created.client;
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
  const slots = globalForDb.dbSlots;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new DbTimeoutError()), QUERY_TIMEOUT_MS);
  });
  let release: (() => void) | undefined;
  try {
    // O limite vale também para a espera na fila: nada fica pendurado para sempre.
    release = await Promise.race([slots.acquire(), timeout]);
    return await Promise.race([run(db), timeout]);
  } catch (err) {
    if (err instanceof DbTimeoutError) {
      console.error("[db] consulta passou de", QUERY_TIMEOUT_MS, "ms: recriando o pool");
      if (globalForDb.dbSlots === slots) resetPool();
    }
    throw err;
  } finally {
    clearTimeout(timer);
    release?.();
  }
}

export { schema };
