# Rock Games

Loja online de jogos digitais (chaves e códigos oficiais, gift cards e assinaturas) para PlayStation, Xbox, Nintendo Switch e PC.

Next.js 15 · TypeScript · Tailwind CSS v4 · Supabase · Drizzle ORM · Mercado Pago · Vercel

## Requisitos

- Node.js 24 ou mais recente
- Um projeto no Supabase (para banco e login). Sem ele, a home roda, mas nada que use dados funciona.

## Como rodar

```bash
npm ci
cp .env.example .env.local   # preencha os valores
npm run dev                  # http://localhost:3000
```

## Scripts

| Comando               | O que faz                                            |
| --------------------- | ---------------------------------------------------- |
| `npm run dev`         | Servidor de desenvolvimento                          |
| `npm run build`       | Build de produção                                    |
| `npm run lint`        | ESLint                                               |
| `npm run typecheck`   | Checagem de tipos                                    |
| `npm test`            | Testes unitários (Vitest)                            |
| `npm run test:e2e`    | Testes e2e (Playwright, celular e desktop)           |
| `npm run format`      | Formata o código com Prettier                        |
| `npm run db:generate` | Gera migração a partir de `src/db/schema.ts`         |
| `npm run db:migrate`  | Aplica as migrações no banco (`DATABASE_URL_DIRECT`) |
| `npm run db:studio`   | Abre o Drizzle Studio                                |

## Banco de dados

O schema fica em [src/db/schema.ts](src/db/schema.ts) e as migrações em `src/db/migrations/`.

- Valores em dinheiro são inteiros em centavos (`*_cents`).
- RLS ligado em todas as tabelas. O catálogo é público para leitura. Cada cliente lê só os próprios pedidos e a própria lista de desejos. Estoque de chaves, pagamentos, cupons e auditoria só o servidor acessa.
- Os códigos das chaves ficam cifrados com pgcrypto. O segredo fica em `KEYS_ENCRYPTION_SECRET`, nunca no banco.
- Um trigger cria o perfil (`profiles`) quando alguém se cadastra no Supabase Auth.

Para mudar o banco: edite o schema, rode `npm run db:generate`, revise o SQL gerado e commite junto. O CI falha se as migrações estiverem inconsistentes.

## Fluxo de trabalho

- `main` sempre publicável. Trabalho em branches curtas (`feat/...`, `fix/...`, `chore/...`).
- Commits no padrão Conventional Commits, em português.
- Todo pull request roda formatação, lint, tipos, testes unitários, checagem de migrações, build e e2e.

Mais contexto em [CLAUDE.md](CLAUDE.md).
