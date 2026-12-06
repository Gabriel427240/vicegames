# Vice Games — contexto do projeto

Loja online de jogos digitais (chaves e códigos oficiais, gift cards, assinaturas) para PlayStation, Xbox, Nintendo Switch e PC. Público: Brasil, preços em R$, interface em português, mobile-first.

Plano completo (arquitetura, páginas, modelo de dados, roadmap): https://claude.ai/artifact/HHHzMmFUB8NBzYSNQTKGPW
Site de referência: https://herogames.com.br/ (herdar a lógica de venda, superar visual, performance e confiança).
Repositório: https://github.com/Gabriel427240/rockgamessite

## Decisões confirmadas

- Só produtos digitais (sem mídia física, sem frete). Confirmado em 05/12/2026.
- Nome da loja: **Vice Games** (antes Rock Games). Trocado em 05/12/2026. A pasta local `D:
ockgames`, o repositório e o projeto do Supabase (`rockgames`) mantêm o nome antigo.
- Ainda não há conta PJ (CNPJ) no Mercado Pago. Desenvolver com credenciais de teste; a conta PJ é pré-requisito para vender de verdade (Fase 2/lançamento).

## Stack

- Next.js 15 (App Router) + TypeScript (strict)
- Tailwind CSS + shadcn/ui
- 3D e animação: React Three Fiber + drei, GSAP (ScrollTrigger), Lenis
- Estado e formulários: Zustand (carrinho), React Hook Form + Zod
- Supabase (Postgres, Auth, Storage, RLS) + Drizzle ORM (migrações versionadas)
- Pagamento: Mercado Pago, Checkout Transparente (Pix + cartão)
- E-mail: Resend + React Email
- Testes: Vitest (unitário), Playwright (e2e). CI no GitHub Actions. Deploy na Vercel.

## Identidade visual

- Logo original em `Logo/` (PNG 1254×1254 com fundo preto, sem transparência). Versão recortada com fundo transparente em `public/logo/vice-games.png` (800×492): controles genéricos (sem símbolos de marcas) atrás de "VICE GAMES" com estrela. Não usar logos de PlayStation, Xbox ou Nintendo na identidade da loja.
- Cores da logo: amarelo `#FCC400` (cor de ação/destaque), branco `#FFFFFF`, preto `#000000`.
- Tema escuro: fundo quase preto, amarelo só para ação (botões, preço no Pix, selos). Tipografia display condensada e pesada, combinando com a logo.
- Direção: "noite de show" — fundo violeta-noite com luzes de neon (magenta/âmbar), vidro translúcido, capas reais dos jogos. Hero da home = carrossel de destaques (arte larga ao fundo + fila 3D de capas em CSS). Escolhido pelo dono em 05/12/2026, após testar "capas flutuando" e "limpo". Não voltar à estrela 3D.
- 3D feito em CSS (perspective/transform), sem WebGL. Sem animações ligadas à rolagem: testadas e descartadas pelo dono em 05/12/2026 (não agregaram e pesaram). Evitar `background-attachment: fixed` e `backdrop-blur` em muitos elementos: travam a rolagem.
- Logo centralizado no cabeçalho; busca à esquerda e atalhos à direita no desktop.
- Capas em `public/capas/<slug>-capa.*` (3:4) e `<slug>-arte.*` (larga); o seed demo grava em `cover_url` e `gallery[0]`.
- Para decisões de UI/UX, usar a skill `ui-ux-pro-max` (em `.claude/skills/`) quando estiver instalada.

## Regras de performance (obrigatórias)

- Cena 3D sempre com `dynamic import`, depois do conteúdo, com imagem estática de fallback.
- Versão estática para `prefers-reduced-motion`, economia de dados e celulares fracos.
- Modelos glTF com Draco, texturas KTX2, cena inteira até ~1,5 MB.
- Metas: LCP < 2,5 s, CLS < 0,1, INP < 200 ms no 4G.
- Nada de 3D no carrinho, checkout e área do cliente.

## Regras de negócio e segurança

- Preço, cupom e total sempre calculados no servidor. O front só exibe.
- Preços em centavos (inteiro) no banco.
- A chave só é liberada após o webhook do Mercado Pago confirmar o pagamento (validar assinatura, processar de forma idempotente).
- Chaves cifradas no banco (pgcrypto), reveladas só ao dono do pedido, com registro em `audit_logs`.
- RLS em toda tabela com dado de cliente. Escrita em preços, estoque e pedidos só no servidor.
- Vender apenas chaves oficiais de distribuidores autorizados. Nunca contas compartilhadas.
- Segredos só em `.env.local` e na Vercel. Nunca commitar `.env*` (exceto `.env.example` sem valores).

## Estrutura de pastas

```text
src/
  app/            (loja)/, (conta)/, admin/, api/
  components/     ui/, three/, motion/
  features/       catalog, cart, checkout, orders, admin
  lib/            supabase, payments, email, crypto, utils
  db/             schema Drizzle, migrações, seed
  styles/
public/           logo, modelos .glb, imagens
tests/
.github/workflows/
```

## Fluxo Git

- `main` sempre publicável. Trabalho em branches curtas: `feat/...`, `fix/...`, `chore/...`.
- Conventional Commits em português (`feat: hero 3D da home`).
- PR para `main` roda lint, typecheck, testes e build. Merge na `main` publica.

## Roadmap do MVP (~7 semanas)

0. Fundação: repo, CI, Tailwind e design system, schema, Supabase e Vercel.
1. Vitrine: home com hero 3D, catálogo com filtros, produto, busca, plataformas.
2. Compra: carrinho, checkout Pix/cartão, webhook, entrega da chave, e-mails. Portão: compra de teste ponta a ponta com Pix.
3. Gestão: admin, área do cliente, cupons, ofertas relâmpago. Portão: Web Vitals na meta e checklist legal.
4. Lançamento: e2e, SEO, LGPD, performance, go-live.

Estado atual: Fases 0, 1 e 2 no ar (Fase 2 publicada em 06/12/2026, sem Mercado Pago: checkout mostra "Pagamentos em breve"). Fase 3 (gestão) publicada em 06/12/2026 (painel admin, cupons, ofertas, login com senha e 2FA); falta o portão da Fase 3 (Web Vitals e checklist legal: termos, privacidade).

- Fase 1 feita: home com hero de destaques, vitrines, `/jogos` com filtros na URL, `/plataforma/[slug]`, `/jogo/[slug]`, `/busca` com autocomplete (`/api/busca`), `/promocoes`, `/pre-venda`. Dados em `src/features/catalog/queries.ts`, com cache de 5 min (tag `catalog`) e estado vazio sem banco.
- Catálogo de demonstração: `npm run db:seed:demo` (remove com `-- --limpar`). Preços ilustrativos, sem chaves. Apagar antes do lançamento.
- Regras de preço de exibição em `src/features/catalog/pricing.ts`: Pix com 5% de desconto, até 6x sem juros (parcela mínima R$ 10). A confirmar com o dono.
- Domínio: vicegamestc.com no ar (05/12/2026) com Vercel DNS. A zona foi ativada pela API (`PATCH /v3/domains/vicegamestc.com` com `zone=true`), pois o painel não criava. Raiz redireciona (308) para www. Registro `A mail 192.185.211.76` (HostGator).
- Fase 2 feita (06/12/2026, branch `feat/fase-2-compra`): carrinho (`src/features/cart`, orçamento no servidor), login sem senha (link mágico + Google, `/entrar`, `/auth/callback` aceita `token_hash` e `code`), checkout Pix, pedido `/pedido/[id]`, `/conta`, webhook `/api/webhooks/mercadopago`, entrega idempotente (`src/features/orders/service.ts`). Testado de ponta a ponta com o gateway simulado.
- Decisões do dono (06/12/2026): e-mails pelo Resend como @vicegamestc.com. Login do cliente trocado (06/12/2026, pedido do dono): e-mail + senha forte (8+, maiúscula, minúscula, número, símbolo; regra também no Supabase) ou Google. Cadastro em `/cadastro` pede nome, CPF, nascimento, celular e endereço com CEP (ViaCEP preenche). E-mail confirmado uma vez no cadastro. "Esqueci minha senha" em `/recuperar-senha` → `/conta/nova-senha`. Conta sem cadastro completo (Google, contas antigas) vai para `/conta/dados?completar=1` antes de comprar. CPF não muda pelo cliente depois de gravado. Sem bloqueio por idade (só guarda a data).
- Painel admin: link mágico (só para e-mails de admin) + 2 fatores com app autenticador (TOTP do Supabase, `/admin/verificar`). `requireAdmin`/`assertAdmin` exigem sessão `aal2`. Admins são adicionados em `/admin/equipe` (cria a conta se não existir; também redefine o 2FA de outro admin e tira acesso). Se o dono perder o celular: apagar o fator com a service role (`auth.admin.mfa.deleteFactor`) e ele cadastra de novo.
- Pagamento simulado (`src/lib/payments/simulated.ts`) só no `npm run dev` sem `MERCADOPAGO_ACCESS_TOKEN`: local, preview e produção usam o MESMO banco. Sem token em deploy, o checkout mostra "Pagamentos em breve".
- Chaves de teste: `npm run db:seed:keys` (códigos `TESTE-...`, source `teste-dev`). Rodar de novo depois de `db:seed:demo`, que recria os produtos e apaga pedidos e chaves de teste.
- Supabase Auth: site_url e retornos configurados pela Management API (`SUPABASE_ACCESS_TOKEN` no `.env.local`). Modelos de e-mail em português só depois do SMTP próprio (Resend). Botão Google aparece com `NEXT_PUBLIC_GOOGLE_LOGIN=1`.
- E-mail de pagamento confirmado pronto (`src/features/orders/notify.ts`, API do Resend sem SDK). Não leva o código da chave: só o link do pedido. Sem `RESEND_API_KEY`, só registra no log.
- Mercado Pago fica para o FINAL do projeto (decisão do dono, 06/12/2026): Pix real e cartão (Card Payment Brick) entram depois das outras fases.
- Resend configurado (06/12/2026): domínio vicegamestc.com verificado (região sa-east-1; DKIM/SPF/MX em `send` e `resend._domainkey`, DMARC p=none, criados no Vercel DNS). Remetente `nao-responda@vicegamestc.com`. Supabase Auth envia pelo SMTP do Resend (limite 60/h), com modelos de link mágico e confirmação em português no formato `token_hash`. `RESEND_API_KEY` e `EMAIL_FROM` na Vercel.
- `KEYS_ENCRYPTION_SECRET` da Vercel (production e preview) alinhado com o `.env.local` em 06/12/2026: as chaves cifradas localmente abrem no site.
- Google OAuth ativo (06/12/2026): cliente "Vice Games site" no projeto "My First Project" do Google Cloud; Supabase com o provedor Google ligado; `NEXT_PUBLIC_GOOGLE_LOGIN=1` local e na Vercel. Credenciais em `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` no `.env.local`.
- Comandos da Vercel: não carregar o `.env.local` no shell (o `VERCEL_TOKEN` de lá é de outro escopo e quebra o `--project vicegames`).
- Fase 3 (06/12/2026, branch `feat/fase-3-gestao`): painel `/admin` (só `profiles.role = 'admin'`), com entrada própria em `/admin/entrar` (pedido do dono): link mágico enviado só para e-mails de admin, com resposta igual para qualquer e-mail; sem login ou com conta de cliente, `/admin` leva para lá. Páginas do painel em `src/app/admin/(painel)/`, com pedidos, jogos e preços (capas no bucket "capas" do Storage), importação de chaves (entrega automática a pedidos pagos que esperavam, como pré-venda), cupons e ofertas relâmpago. Toda ação do admin grava em `audit_logs`.
- Cupons (`src/features/cart/coupon.ts`): validados e calculados no servidor a cada orçamento; o Pix dá os 5% em cima do total com cupom; o pedido nunca fica abaixo de R$ 1,00. O uso é contado ao criar o pedido (update atômico respeitando o limite) e devolvido quando o pedido é cancelado ou vence. Ainda não há limite por cliente.
- Datas do admin em horário de Brasília (`src/lib/utils/datetime.ts`, UTC−3 fixo). Oferta que "começa agora" usa o `now()` do banco.
- Formulários do admin enviam com `onSubmit` + `startTransition` (helper `keepValues`), porque o `action={...}` do React 19 limpa os campos mesmo quando dá erro.

## Armadilhas conhecidas

- Postgres via pooler do Supabase (modo transaction): toda consulta passa por `withDb` (`src/db/index.ts`), que limita as consultas simultâneas ao tamanho do pool. Sem isso, o postgres.js encadeia consultas na mesma conexão e o pooler trava até o timeout.
- Funções da Vercel fixadas em São Paulo (`vercel.json`, `gru1`), perto do banco.

## Ambiente local

- Projeto em `D:\rockgames` (fora do OneDrive). O disco C: está quase cheio: mantenha caches e arquivos pesados no D:.
- Cache do npm em `D:\npm-cache`. Navegadores do Playwright em `D:\ms-playwright` (variável de usuário `PLAYWRIGHT_BROWSERS_PATH`).
- Testes (Vitest) pelo PowerShell em `D:
ockgames`: no Git Bash (`/d/rockgames`) o Vitest falha com "failed to find the current suite".
- O npm bloqueia scripts de instalação: depois de `npm ci`, rode `npm approve-scripts esbuild` se o Vitest ou o drizzle-kit reclamarem do esbuild.
