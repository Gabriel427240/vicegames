import { z } from "zod";

/**
 * Variáveis de ambiente validadas.
 * As do servidor são lidas sob demanda, para o build e os testes rodarem sem segredos.
 */

const serverSchema = z.object({
  DATABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  /** Chave simétrica do pgcrypto para cifrar as chaves dos jogos. Mínimo de 32 caracteres. */
  KEYS_ENCRYPTION_SECRET: z.string().min(32),
  MERCADOPAGO_ACCESS_TOKEN: z.string().min(1),
  MERCADOPAGO_WEBHOOK_SECRET: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  EMAIL_FROM: z.string().min(3),
});

const publicSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY: z.string().min(1),
});

export type ServerEnv = z.infer<typeof serverSchema>;
export type PublicEnv = z.infer<typeof publicSchema>;

let cachedServer: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("serverEnv() não pode ser usado no navegador.");
  }
  cachedServer ??= parse(serverSchema, process.env, "servidor");
  return cachedServer;
}

export function publicEnv(): PublicEnv {
  // Referências literais: o Next só injeta NEXT_PUBLIC_* no cliente quando escritas assim.
  return parse(
    publicSchema,
    {
      NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY: process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY,
    },
    "público",
  );
}

const supabasePublicSchema = publicSchema.pick({
  NEXT_PUBLIC_SUPABASE_URL: true,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: true,
});

/** Só as variáveis públicas do Supabase, para os clientes não dependerem das outras integrações. */
export function supabasePublicEnv() {
  return parse(
    supabasePublicSchema,
    {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    },
    "Supabase",
  );
}

/** URL do Postgres (servidor), ou null se não configurada (CI, build sem banco). */
export function databaseUrl(): string | null {
  if (typeof window !== "undefined") {
    throw new Error("databaseUrl() não pode ser usado no navegador.");
  }
  const result = z.url().safeParse(process.env.DATABASE_URL);
  return result.success ? result.data : null;
}

/** Só a service role do Supabase (servidor). */
export function supabaseServiceRoleKey(): string {
  if (typeof window !== "undefined") {
    throw new Error("supabaseServiceRoleKey() não pode ser usado no navegador.");
  }
  return parse(serverSchema.pick({ SUPABASE_SERVICE_ROLE_KEY: true }), process.env, "Supabase")
    .SUPABASE_SERVICE_ROLE_KEY;
}

function parse<T extends z.ZodType>(schema: T, input: unknown, label: string): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Variáveis de ambiente (${label}) inválidas ou ausentes: ${missing}`);
  }
  return result.data;
}

/** Só o segredo de cifragem das chaves (servidor). */
export function keysEncryptionSecret(): string {
  if (typeof window !== "undefined") {
    throw new Error("keysEncryptionSecret() não pode ser usado no navegador.");
  }
  return parse(serverSchema.pick({ KEYS_ENCRYPTION_SECRET: true }), process.env, "chaves")
    .KEYS_ENCRYPTION_SECRET;
}
