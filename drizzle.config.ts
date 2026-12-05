import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// Local: carrega o .env.local (no CI as variáveis já vêm do ambiente).
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  casing: "snake_case",
  // Gerencia RLS/políticas e ignora schemas do Supabase (auth, storage...).
  entities: { roles: { provider: "supabase" } },
  schemaFilter: ["public"],
  dbCredentials: {
    // Use a conexão direta (porta 5432) para migrações, não o pooler.
    url: process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL ?? "",
  },
  strict: true,
  verbose: true,
});
