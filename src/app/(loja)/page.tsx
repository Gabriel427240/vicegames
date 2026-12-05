import { BadgeCheck, Headset, Mail, Zap } from "lucide-react";
import Link from "next/link";
import { Countdown } from "@/components/motion/countdown";
import { Shelf } from "@/features/catalog/components/game-grid";
import { FAMILY_META, FAMILY_ORDER } from "@/features/catalog/platform-meta";
import { getGenres, shelf } from "@/features/catalog/queries";
import { Hero } from "@/features/home/hero";

export const revalidate = 300;

const benefits = [
  { icon: Zap, title: "Pix ou cartão", text: "Pix com desconto e aprovação na hora" },
  { icon: Mail, title: "Entrega imediata", text: "Código no e-mail e na sua conta" },
  { icon: BadgeCheck, title: "Chaves oficiais", text: "Só de distribuidores autorizados" },
  { icon: Headset, title: "Suporte humano", text: "Ajuda de verdade para ativar" },
] as const;

export default async function HomePage() {
  const [highlights, discounts, preorders, genres, ...byFamily] = await Promise.all([
    shelf({ ordem: "destaque" }, 10),
    shelf({ ofertas: true, ordem: "desconto" }, 5),
    shelf({ preVenda: true, ordem: "lancamento" }, 5),
    getGenres(),
    ...FAMILY_ORDER.map((f) => shelf({ plataforma: f }, 5)),
  ]);

  const flash = highlights.filter((g) => g.flashEndsAt);
  const flashEnds = flash
    .map((g) => g.flashEndsAt!)
    .sort()
    .at(0);
  const featured = highlights.filter((g) => !g.flashEndsAt).slice(0, 5);

  return (
    <div className="flex flex-col gap-14 pb-8">
      <Hero />

      <section aria-label="Por que comprar na Vice Games">
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {benefits.map(({ icon: Icon, title, text }) => (
            <li
              key={title}
              className="flex items-start gap-3 rounded-lg border border-border bg-surface p-4"
            >
              <Icon className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <p className="font-display text-base font-bold uppercase">{title}</p>
                <p className="text-sm text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {flash.length > 0 && flashEnds && (
        <Shelf
          title="Ofertas relâmpago"
          eyebrow="Só por pouco tempo"
          href="/promocoes"
          games={flash}
          aside={
            <Countdown
              endsAt={flashEnds}
              label="Termina em"
              className="rounded-md bg-danger/15 px-3 py-1.5 text-sm text-danger"
            />
          }
        />
      )}

      <Shelf title="Destaques" eyebrow="Escolha a dedo" href="/jogos" games={featured} />

      <Shelf
        title="Maiores descontos"
        eyebrow="Ranking"
        href="/jogos?ofertas=1&ordem=desconto"
        games={discounts}
        ranked
      />

      {FAMILY_ORDER.map((f, i) => (
        <Shelf
          key={f}
          title={FAMILY_META[f].label}
          eyebrow="Vitrine"
          href={`/plataforma/${f}`}
          games={byFamily[i] ?? []}
        />
      ))}

      <Shelf title="Pré-venda" eyebrow="Garanta antes" href="/pre-venda" games={preorders} />

      {genres.length > 0 && (
        <section aria-labelledby="generos" className="flex flex-col gap-4">
          <h2 id="generos" className="font-display-heavy text-3xl sm:text-4xl">
            Por gênero
          </h2>
          <ul className="flex flex-wrap gap-2">
            {genres.map((g) => (
              <li key={g.slug}>
                <Link
                  href={`/jogos?genero=${g.slug}`}
                  className="flex h-11 items-center rounded-full border border-border bg-surface px-5 font-display text-base font-bold uppercase hover:border-brand hover:text-brand"
                >
                  {g.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
