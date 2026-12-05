import { BadgeCheck, Headset, Mail, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { TiltCard } from "@/components/motion/tilt-card";
import { Countdown } from "@/components/motion/countdown";
import { Shelf } from "@/features/catalog/components/game-grid";
import { FAMILY_META, FAMILY_ORDER } from "@/features/catalog/platform-meta";
import { getGenres, shelf } from "@/features/catalog/queries";
import { Hero } from "@/features/home/hero";
import { HeroClean } from "@/features/home/hero-clean";
import { HeroFloating } from "@/features/home/hero-floating";

export type HeroVariant = "destaques" | "flutuante" | "limpo";

const benefits = [
  { icon: Zap, title: "Pix ou cartão", text: "Pix com desconto e aprovação na hora" },
  { icon: Mail, title: "Entrega imediata", text: "Código no e-mail e na sua conta" },
  { icon: BadgeCheck, title: "Chaves oficiais", text: "Só de distribuidores autorizados" },
  { icon: Headset, title: "Suporte humano", text: "Ajuda de verdade para ativar" },
] as const;

export async function HomeView({ variant = "destaques" }: { variant?: HeroVariant }) {
  const [highlights, discounts, preorders, genres, ...byFamily] = await Promise.all([
    shelf({ ordem: "destaque" }, 10),
    shelf({ ofertas: true, ordem: "desconto" }, 5),
    shelf({ preVenda: true, ordem: "lancamento" }, 5),
    getGenres(),
    ...FAMILY_ORDER.map((f) => shelf({ plataforma: f }, 12)),
  ]);

  const flash = highlights.filter((g) => g.flashEndsAt);
  const flashEnds = flash
    .map((g) => g.flashEndsAt!)
    .sort()
    .at(0);
  const featured = highlights.filter((g) => !g.flashEndsAt).slice(0, 5);
  // Capas dos blocos de plataforma: sem repetir o mesmo jogo entre plataformas.
  const usedCovers = new Set<string>();
  const familyCovers = FAMILY_ORDER.map((_, i) => {
    const pool = (byFamily[i] ?? []).filter((g) => g.coverUrl);
    const fresh = pool.filter((g) => !usedCovers.has(g.slug));
    const pick = [...fresh, ...pool.filter((g) => usedCovers.has(g.slug))].slice(0, 3);
    pick.forEach((g) => usedCovers.add(g.slug));
    return pick;
  });
  // Hero: jogos com arte, priorizando ofertas relâmpago e destaques.
  const heroGames = [...flash, ...highlights.filter((g) => !g.flashEndsAt)]
    .filter((g) => g.artUrl && g.coverUrl)
    .slice(0, 6);

  return (
    <div className="flex flex-col gap-14 pb-8">
      {variant === "flutuante" ? (
        <HeroFloating games={heroGames} />
      ) : variant === "limpo" ? (
        <HeroClean />
      ) : (
        <Hero games={heroGames} />
      )}

      <section aria-label="Por que comprar na Vice Games">
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {benefits.map(({ icon: Icon, title, text }) => (
            <li
              key={title}
              className="glass flex items-start gap-3 rounded-2xl p-4"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand">
                <Icon className="size-5" aria-hidden="true" />
              </span>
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

      <section aria-labelledby="plataformas" className="flex flex-col gap-4">
        <div>
          <p className="font-display text-sm font-extrabold tracking-widest text-brand uppercase">
            Escolha seu time
          </p>
          <h2 id="plataformas" className="font-display-heavy text-3xl sm:text-4xl">
            Plataformas
          </h2>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {FAMILY_ORDER.map((f, i) => {
            const covers = familyCovers[i] ?? [];
            const accent = FAMILY_META[f].accent;
            return (
              <li key={f}>
                <TiltCard className="overflow-hidden rounded-2xl border border-white/10">
                  <Link
                    href={`/plataforma/${f}`}
                    className="relative flex aspect-[4/5] flex-col justify-end p-4 sm:aspect-[5/6]"
                    style={{
                      background: `radial-gradient(120% 90% at 50% 0%, ${accent}cc, transparent 65%), linear-gradient(180deg, ${accent}33, #0c0818)`,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-[8%] flex h-[58%] justify-center [transform-style:preserve-3d]"
                    >
                      {covers.map((g, j) => (
                        <span
                          key={g.slug}
                          className="absolute aspect-[3/4] h-full overflow-hidden rounded-lg border border-white/20 shadow-[0_20px_40px_-10px_rgb(0_0_0/0.7)] transition-transform duration-500"
                          style={{
                            transform: `translateX(${(j - (covers.length - 1) / 2) * 38}%) rotate(${(j - (covers.length - 1) / 2) * 8}deg) translateZ(${j === 1 ? 30 : 0}px)`,
                            zIndex: j === 1 ? 2 : 1,
                          }}
                        >
                          <Image src={g.coverUrl!} alt="" fill sizes="140px" className="object-cover" />
                        </span>
                      ))}
                    </span>
                    <span className="relative font-display-heavy text-2xl sm:text-3xl">
                      {FAMILY_META[f].label}
                    </span>
                    <span className="relative text-sm text-white/75">Ver jogos →</span>
                  </Link>
                </TiltCard>
              </li>
            );
          })}
        </ul>
      </section>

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
                  className="glass flex h-11 items-center rounded-full px-5 font-display text-base font-bold uppercase transition-colors hover:border-brand hover:text-brand"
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
