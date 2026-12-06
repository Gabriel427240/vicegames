/**
 * Schema do banco (Supabase Postgres) em Drizzle.
 *
 * Regras que este arquivo garante:
 * - Valores em dinheiro são inteiros em centavos (sufixo `_cents`).
 * - RLS ligado em todas as tabelas. Quem não tem política de escrita só é escrito
 *   pelo servidor (conexão direta ou service role, que ignoram RLS).
 * - O código da chave fica cifrado (pgcrypto) em `key_inventory.code_encrypted`.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgPolicy,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { anonRole, authenticatedRole, authUid, authUsers } from "drizzle-orm/supabase";

// ---------------------------------------------------------------------------
// Tipos auxiliares
// ---------------------------------------------------------------------------

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/** Leitura pública do catálogo (visitantes e logados). */
const publicRead = (name: string, using = sql`true`) =>
  pgPolicy(name, { for: "select", to: [anonRole, authenticatedRole], using });

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const userRole = pgEnum("user_role", ["customer", "admin"]);
export const productType = pgEnum("product_type", ["key", "gift_card", "subscription"]);
export const keyStatus = pgEnum("key_status", ["available", "reserved", "sold", "revoked"]);
export const orderStatus = pgEnum("order_status", [
  "pending",
  "paid",
  "delivered",
  "cancelled",
  "refunded",
]);
export const paymentMethod = pgEnum("payment_method", ["pix", "card"]);
export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "approved",
  "rejected",
  "cancelled",
  "refunded",
  "charged_back",
]);
export const couponType = pgEnum("coupon_type", ["percent", "fixed"]);

// ---------------------------------------------------------------------------
// Clientes
// ---------------------------------------------------------------------------

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey(),
    fullName: text("full_name"),
    /** Só dígitos, 11 caracteres. Exigido para Pix. */
    cpf: varchar("cpf", { length: 11 }),
    /** Celular, só dígitos com DDD (10 ou 11). */
    phone: varchar("phone", { length: 20 }),
    birthDate: date("birth_date"),
    /** Endereço do cadastro (CEP só dígitos, UF em maiúsculas). */
    cep: varchar("cep", { length: 8 }),
    street: text("street"),
    number: varchar("number", { length: 20 }),
    complement: text("complement"),
    district: text("district"),
    city: text("city"),
    state: varchar("state", { length: 2 }),
    role: userRole("role").notNull().default("customer"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    foreignKey({ columns: [t.id], foreignColumns: [authUsers.id] }).onDelete("cascade"),
    uniqueIndex("profiles_cpf_key").on(t.cpf),
    check("profiles_cpf_digits", sql`${t.cpf} is null or ${t.cpf} ~ '^[0-9]{11}$'`),
    check("profiles_cep_digits", sql`${t.cep} is null or ${t.cep} ~ '^[0-9]{8}$'`),
    check("profiles_state_uf", sql`${t.state} is null or ${t.state} ~ '^[A-Z]{2}$'`),
    // Só leitura do próprio perfil. Alterações (inclusive role) passam pelo servidor.
    pgPolicy("profiles_select_own", {
      for: "select",
      to: authenticatedRole,
      using: sql`${t.id} = ${authUid}`,
    }),
  ],
).enableRLS();

// ---------------------------------------------------------------------------
// Catálogo
// ---------------------------------------------------------------------------

export const platforms = pgTable(
  "platforms",
  {
    id: smallint("id").primaryKey().generatedAlwaysAsIdentity(),
    slug: varchar("slug", { length: 40 }).notNull().unique(),
    name: varchar("name", { length: 60 }).notNull(),
    /** Família para agrupar vitrines: playstation, xbox, nintendo, pc. */
    family: varchar("family", { length: 20 }).notNull(),
    color: varchar("color", { length: 7 }),
    icon: varchar("icon", { length: 60 }),
    sortOrder: smallint("sort_order").notNull().default(0),
  },
  () => [publicRead("platforms_public_read")],
).enableRLS();

export const genres = pgTable(
  "genres",
  {
    id: smallint("id").primaryKey().generatedAlwaysAsIdentity(),
    slug: varchar("slug", { length: 40 }).notNull().unique(),
    name: varchar("name", { length: 60 }).notNull(),
  },
  () => [publicRead("genres_public_read")],
).enableRLS();

export const games = pgTable(
  "games",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: varchar("slug", { length: 120 }).notNull().unique(),
    title: text("title").notNull(),
    description: text("description"),
    franchise: text("franchise"),
    releaseDate: date("release_date"),
    coverUrl: text("cover_url"),
    gallery: jsonb("gallery").$type<string[]>().notNull().default([]),
    trailerUrl: text("trailer_url"),
    /** Classificação indicativa (L, 10, 12, 14, 16, 18). */
    ageRating: varchar("age_rating", { length: 2 }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("games_search_idx").using(
      "gin",
      sql`to_tsvector('portuguese', ${t.title} || ' ' || coalesce(${t.franchise}, ''))`,
    ),
    publicRead("games_public_read"),
  ],
).enableRLS();

export const gameGenres = pgTable(
  "game_genres",
  {
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    genreId: smallint("genre_id")
      .notNull()
      .references(() => genres.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.genreId] }), publicRead("game_genres_public_read")],
).enableRLS();

/** O item que de fato se vende: um jogo numa plataforma, com preço e tipo. */
export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "restrict" }),
    platformId: smallint("platform_id")
      .notNull()
      .references(() => platforms.id, { onDelete: "restrict" }),
    type: productType("type").notNull().default("key"),
    region: varchar("region", { length: 20 }).notNull().default("BR"),
    /** Nome da edição/variação (ex.: "Edição Deluxe", "12 meses"). */
    edition: text("edition"),
    priceCents: integer("price_cents").notNull(),
    oldPriceCents: integer("old_price_cents"),
    active: boolean("active").notNull().default(true),
    preorder: boolean("preorder").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("products_game_idx").on(t.gameId),
    index("products_platform_idx").on(t.platformId),
    check("products_price_positive", sql`${t.priceCents} > 0`),
    check(
      "products_old_price_gt_price",
      sql`${t.oldPriceCents} is null or ${t.oldPriceCents} > ${t.priceCents}`,
    ),
    publicRead("products_public_read", sql`${t.active}`),
  ],
).enableRLS();

/** Estoque de chaves. Sem política: só o servidor lê, cifra e decifra. */
export const keyInventory = pgTable(
  "key_inventory",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    codeEncrypted: bytea("code_encrypted").notNull(),
    /** Hash (sha256) do código em claro, para impedir chave duplicada sem decifrar. */
    codeHash: varchar("code_hash", { length: 64 }).notNull().unique(),
    status: keyStatus("status").notNull().default("available"),
    source: text("source").notNull(),
    batch: text("batch"),
    reservedUntil: timestamp("reserved_until", { withTimezone: true }),
    soldAt: timestamp("sold_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("key_inventory_available_idx")
      .on(t.productId)
      .where(sql`${t.status} = 'available'`),
  ],
).enableRLS();

export const flashSales = pgTable(
  "flash_sales",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    priceCents: integer("price_cents").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("flash_sales_window_idx").on(t.startsAt, t.endsAt),
    check("flash_sales_price_positive", sql`${t.priceCents} > 0`),
    check("flash_sales_window", sql`${t.endsAt} > ${t.startsAt}`),
    publicRead("flash_sales_public_read"),
  ],
).enableRLS();

export const banners = pgTable(
  "banners",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    imageUrl: text("image_url").notNull(),
    link: text("link"),
    sortOrder: smallint("sort_order").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [publicRead("banners_public_read", sql`${t.active}`)],
).enableRLS();

// ---------------------------------------------------------------------------
// Vendas
// ---------------------------------------------------------------------------

/** Cupons são validados só no servidor: sem política de leitura. */
export const coupons = pgTable(
  "coupons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: varchar("code", { length: 40 }).notNull().unique(),
    type: couponType("type").notNull(),
    /** percent: pontos-base (1000 = 10%). fixed: centavos. */
    value: integer("value").notNull(),
    minSubtotalCents: integer("min_subtotal_cents").notNull().default(0),
    validFrom: timestamp("valid_from", { withTimezone: true }),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    usageLimit: integer("usage_limit"),
    usedCount: integer("used_count").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    check("coupons_value_positive", sql`${t.value} > 0`),
    check("coupons_percent_max", sql`${t.type} <> 'percent' or ${t.value} <= 10000`),
  ],
).enableRLS();

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    status: orderStatus("status").notNull().default("pending"),
    subtotalCents: integer("subtotal_cents").notNull(),
    discountCents: integer("discount_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull(),
    paymentMethod: paymentMethod("payment_method").notNull(),
    couponId: uuid("coupon_id").references(() => coupons.id, { onDelete: "set null" }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("orders_user_idx").on(t.userId, t.createdAt),
    check(
      "orders_totals",
      sql`${t.discountCents} >= 0 and ${t.totalCents} = ${t.subtotalCents} - ${t.discountCents} and ${t.totalCents} >= 0`,
    ),
    pgPolicy("orders_select_own", {
      for: "select",
      to: authenticatedRole,
      using: sql`${t.userId} = ${authUid}`,
    }),
  ],
).enableRLS();

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    /** Preço congelado no momento da compra. */
    unitPriceCents: integer("unit_price_cents").notNull(),
    /** Preenchido só após o pagamento aprovado. Uma chave pertence a um único item. */
    keyId: uuid("key_id")
      .unique()
      .references(() => keyInventory.id, { onDelete: "restrict" }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    check("order_items_price_positive", sql`${t.unitPriceCents} > 0`),
    pgPolicy("order_items_select_own", {
      for: "select",
      to: authenticatedRole,
      using: sql`exists (select 1 from ${orders} o where o.id = ${t.orderId} and o.user_id = ${authUid})`,
    }),
  ],
).enableRLS();

/** Eventos do gateway. Idempotência pelo par (gateway, gateway_payment_id). */
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    gateway: varchar("gateway", { length: 30 }).notNull().default("mercadopago"),
    gatewayPaymentId: varchar("gateway_payment_id", { length: 80 }).notNull(),
    status: paymentStatus("status").notNull(),
    amountCents: integer("amount_cents").notNull(),
    payload: jsonb("payload").notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("payments_gateway_id_key").on(t.gateway, t.gatewayPaymentId),
    index("payments_order_idx").on(t.orderId),
  ],
).enableRLS();

export const wishlists = pgTable(
  "wishlists",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.productId] }),
    pgPolicy("wishlists_select_own", {
      for: "select",
      to: authenticatedRole,
      using: sql`${t.userId} = ${authUid}`,
    }),
    pgPolicy("wishlists_insert_own", {
      for: "insert",
      to: authenticatedRole,
      withCheck: sql`${t.userId} = ${authUid}`,
    }),
    pgPolicy("wishlists_delete_own", {
      for: "delete",
      to: authenticatedRole,
      using: sql`${t.userId} = ${authUid}`,
    }),
  ],
).enableRLS();

// ---------------------------------------------------------------------------
// Auditoria
// ---------------------------------------------------------------------------

/** Ações do admin e revelação de chaves. Só o servidor escreve e lê. */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: uuid("actor_id").references(() => profiles.id, { onDelete: "set null" }),
    action: varchar("action", { length: 60 }).notNull(),
    entity: varchar("entity", { length: 60 }).notNull(),
    entityId: text("entity_id"),
    data: jsonb("data"),
    ip: varchar("ip", { length: 45 }),
    createdAt: createdAt(),
  },
  (t) => [
    index("audit_logs_entity_idx").on(t.entity, t.entityId),
    index("audit_logs_created_idx").on(t.createdAt),
  ],
).enableRLS();
