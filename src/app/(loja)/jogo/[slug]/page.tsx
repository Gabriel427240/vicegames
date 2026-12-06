import { CalendarClock, KeyRound, ShieldCheck, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Countdown } from "@/components/motion/countdown";
import { Button } from "@/components/ui/button";
import { GameCover } from "@/features/catalog/components/game-cover";
import { Shelf } from "@/features/catalog/components/game-grid";
import { DiscountBadge, PriceTag } from "@/features/catalog/components/price-tag";
import { FAMILY_META } from "@/features/catalog/platform-meta";
import { priceDisplay } from "@/features/catalog/pricing";
import { getGame, getRelated } from "@/features/catalog/queries";
import type { ProductOffer } from "@/features/catalog/types";
import { formatBRL } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

const TYPE_LABEL: Record<ProductOffer["type"], string> = {
  key: "Chave de ativação",
  gift_card: "Gift card",
  subscription: "Assinatura",
};

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const game = await getGame(slug);
  if (!game) return { title: "Jogo não encontrado" };
  const cheapest = Math.min(...game.offers.map((o) => o.priceCents));
  const platforms = [...new Set(game.offers.map((o) => o.platform.name))].join(", ");
  const description = game.offers.length
    ? `${game.title} para ${platforms}. A partir de ${formatBRL(priceDisplay(cheapest).pixCents)} no Pix, com entrega imediata.`
    : (game.description ?? undefined);
  return {
    title: game.title,
    description,
    alternates: { canonical: `/jogo/${game.slug}` },
    openGraph: { title: game.title, description, type: "website" },
  };
}

export default async function JogoPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const { slug } = await params;
  const [game, related, query] = await Promise.all([getGame(slug), getRelated(slug), searchParams]);
  if (!game || !game.offers.length) notFound();

  const wanted = typeof query.plataforma === "string" ? query.plataforma : undefined;
  const offer = game.offers.find((o) => o.platform.slug === wanted) ?? game.offers[0]!;
  const family = offer.platform.family;
  const meta = FAMILY_META[family];
  const { discount, pixCents } = priceDisplay(offer.priceCents, offer.oldPriceCents);
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = offer.preorder && game.releaseDate && game.releaseDate > today;

  // Dados estruturados para o Google (Product + Offer).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: game.title,
    description: game.description ?? undefined,
    category: "Jogos digitais",
    offers: game.offers.map((o) => ({
      "@type": "Offer",
      name: `${game.title} - ${o.platform.name}`,
      priceCurrency: "BRL",
      price: (priceDisplay(o.priceCents).pixCents / 100).toFixed(2),
      availability: o.preorder ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
      url: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/jogo/${game.slug}?plataforma=${o.platform.slug}`,
    })),
  };

  return (
    <div className="flex flex-col gap-14 pt-6 pb-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <nav aria-label="Trilha" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-foreground">
              Início
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/plataforma/${family}`} className="hover:text-foreground">
              {meta.label}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="line-clamp-1 text-foreground">
            {game.title}
          </li>
        </ol>
      </nav>

      <div className="grid gap-8 md:grid-cols-[minmax(0,20rem)_1fr] lg:gap-12">
        <div className="mx-auto w-full max-w-72 md:max-w-none">
          <GameCover
            slug={game.slug}
            title={game.title}
            coverUrl={game.coverUrl}
            family={family}
            priority
            sizes="(min-width: 768px) 320px, 288px"
            className="rounded-lg border border-border"
          />
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              {game.genres.map((g) => (
                <Link
                  key={g.slug}
                  href={`/jogos?genero=${g.slug}`}
                  className="rounded-full border border-border px-3 py-1 text-xs text-muted hover:text-foreground"
                >
                  {g.name}
                </Link>
              ))}
            </div>
            <h1 className="font-display-heavy text-4xl text-balance sm:text-5xl">{game.title}</h1>
            {game.description && <p className="max-w-2xl text-muted">{game.description}</p>}
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold">Plataforma</legend>
            <ul className="flex flex-wrap gap-2">
              {game.offers.map((o) => {
                const selected = o.id === offer.id;
                return (
                  <li key={o.id}>
                    <Link
                      href={`/jogo/${game.slug}?plataforma=${o.platform.slug}`}
                      scroll={false}
                      replace
                      aria-current={selected ? "true" : undefined}
                      className={cn(
                        "flex min-h-11 flex-col justify-center rounded-md border px-4 py-1.5 text-sm transition-colors",
                        selected
                          ? "border-brand bg-brand/10 text-foreground"
                          : "border-border bg-surface text-muted hover:border-muted hover:text-foreground",
                      )}
                    >
                      <span className="font-semibold">{o.platform.name}</span>
                      {o.edition && <span className="text-xs text-muted">{o.edition}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </fieldset>

          <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5">
            <div className="flex flex-wrap items-center gap-2">
              <DiscountBadge percent={discount} />
              {offer.flashEndsAt && (
                <Countdown
                  endsAt={offer.flashEndsAt}
                  label="Oferta relâmpago termina em"
                  className="rounded-md bg-danger/15 px-3 py-1 text-sm text-danger"
                />
              )}
            </div>
            <PriceTag priceCents={offer.priceCents} oldPriceCents={offer.oldPriceCents} size="lg" />
            <p className="flex items-center gap-2 text-sm text-success">
              <Zap className="size-4" aria-hidden="true" />
              Economize {formatBRL(offer.priceCents - pixCents)} pagando no Pix
            </p>
            {upcoming && game.releaseDate && (
              <p className="flex items-center gap-2 text-sm text-info">
                <CalendarClock className="size-4" aria-hidden="true" />
                Pré-venda: o código chega em {formatDate(game.releaseDate)}
              </p>
            )}
            <Button size="lg" disabled className="w-full sm:w-auto">
              Compras abrem em breve
            </Button>
            <p className="text-xs text-subtle">
              O carrinho e o pagamento por Pix e cartão chegam na próxima etapa da loja.
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-subtle">Tipo</dt>
              <dd className="font-medium">{TYPE_LABEL[offer.type]}</dd>
            </div>
            <div>
              <dt className="text-subtle">Região</dt>
              <dd className="font-medium">{offer.region === "BR" ? "Brasil" : offer.region}</dd>
            </div>
            <div>
              <dt className="text-subtle">Entrega</dt>
              <dd className="font-medium">{upcoming ? "No lançamento" : "Imediata"}</dd>
            </div>
            {game.releaseDate && (
              <div>
                <dt className="text-subtle">Lançamento</dt>
                <dd className="font-medium">{formatDate(game.releaseDate)}</dd>
              </div>
            )}
          </dl>

          <ul className="flex flex-col gap-2 text-sm text-muted">
            <li className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-brand" aria-hidden="true" />
              Código oficial, de distribuidor autorizado
            </li>
            <li className="flex items-center gap-2">
              <KeyRound className="size-4 text-brand" aria-hidden="true" />
              Chave liberada assim que o pagamento é confirmado
            </li>
          </ul>
        </div>
      </div>

      <section aria-labelledby="como-ativar" className="flex flex-col gap-4">
        <h2 id="como-ativar" className="font-display-heavy text-3xl">
          Como ativar no {meta.label}
        </h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {meta.activation.map((step, i) => (
            <li key={step} className="flex gap-3 rounded-lg border border-border bg-surface p-4">
              <span className="font-display-heavy text-3xl text-brand" aria-hidden="true">
                {i + 1}
              </span>
              <span className="text-sm text-muted">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <Shelf title="Você também pode gostar" games={related} />
    </div>
  );
}
