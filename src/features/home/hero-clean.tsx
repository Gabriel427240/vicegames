import Image from "next/image";
import Link from "next/link";
import { SearchBox } from "@/components/layout/search-box";
import { Button } from "@/components/ui/button";
import { FAMILY_META, FAMILY_ORDER } from "@/features/catalog/platform-meta";

/** Variante do hero: limpa, sem 3D. Logo, chamada, busca grande e atalhos. */
export function HeroClean() {
  return (
    <section
      aria-labelledby="hero-titulo"
      className="relative isolate mt-4 overflow-hidden rounded-[1.75rem] border border-white/10 bg-[linear-gradient(135deg,#1a1338,#0c0818_60%)] px-6 py-12 text-center sm:px-10 sm:py-16"
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 -top-40 -z-10 mx-auto h-80 w-[40rem] max-w-full rounded-full bg-brand/15 blur-3xl"
      />
      <Image
        src="/logo/vice-games.png"
        alt=""
        width={800}
        height={492}
        priority
        sizes="260px"
        className="mx-auto h-28 w-auto sm:h-36"
      />
      <h1
        id="hero-titulo"
        className="mx-auto mt-6 max-w-3xl font-display-heavy text-4xl text-balance sm:text-6xl"
      >
        Seu próximo jogo, <span className="text-brand">no volume máximo</span>
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-base text-muted sm:text-lg">
        Chaves oficiais para PlayStation, Xbox, Nintendo Switch e PC. Pix com desconto e código na
        hora.
      </p>
      <SearchBox className="mx-auto mt-8 max-w-xl text-left" />
      <ul className="mt-6 flex flex-wrap justify-center gap-2" aria-label="Plataformas">
        {FAMILY_ORDER.map((f) => (
          <li key={f}>
            <Link
              href={`/plataforma/${f}`}
              className="flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 font-display text-base font-bold uppercase hover:border-brand hover:text-brand"
            >
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ background: FAMILY_META[f].accent }}
              />
              {FAMILY_META[f].label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex justify-center gap-3">
        <Button asChild size="lg">
          <Link href="/promocoes">Ver ofertas</Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href="/jogos">Todos os jogos</Link>
        </Button>
      </div>
    </section>
  );
}
