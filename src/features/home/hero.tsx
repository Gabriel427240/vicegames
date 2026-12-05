import Link from "next/link";
import { HeroStage } from "@/components/three/hero-stage";
import { Button } from "@/components/ui/button";
import { FAMILY_META, FAMILY_ORDER } from "@/features/catalog/platform-meta";

/** Versão estática do palco (CSS + SVG): é o que aparece sem 3D e enquanto a cena carrega. */
function StaticStage() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(60%_70%_at_50%_0%,rgb(255_244_214/0.18),transparent_70%),radial-gradient(35%_60%_at_25%_0%,rgb(252_196_0/0.14),transparent_70%),radial-gradient(35%_60%_at_75%_0%,rgb(255_255_255/0.1),transparent_70%)]" />
      <div className="absolute bottom-[14%] left-1/2 h-[18%] w-[70%] -translate-x-1/2 rounded-[50%] border-2 border-brand/60 shadow-[0_0_60px_rgb(252_196_0/0.35)]" />
      <svg
        viewBox="0 0 24 24"
        className="absolute top-[18%] left-1/2 size-[38%] max-h-64 max-w-64 -translate-x-1/2 text-brand drop-shadow-[0_0_40px_rgb(252_196_0/0.6)]"
      >
        <path
          fill="currentColor"
          d="M12 1.5l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.6l-6.4 3.5L7 14l-5.3-5 7.2-.9z"
        />
      </svg>
    </div>
  );
}

export function Hero() {
  return (
    <section
      aria-labelledby="hero-titulo"
      className="relative isolate mt-4 overflow-hidden rounded-lg border border-border bg-background"
    >
      <div className="grid min-h-[34rem] md:min-h-[32rem] md:grid-cols-[1fr_1.1fr]">
        {/* Palco: atrás do texto no celular, à direita no desktop */}
        <div className="absolute inset-x-0 top-0 h-80 [mask-image:linear-gradient(to_bottom,black_70%,transparent)] md:relative md:inset-auto md:order-2 md:h-auto md:[mask-image:linear-gradient(to_right,transparent,black_25%)]">
          <StaticStage />
          <HeroStage />
        </div>

        <div className="relative z-10 flex flex-col justify-end gap-5 p-6 pt-72 sm:p-10 sm:pt-72 md:justify-center md:pt-10">
          <p className="font-display text-sm font-extrabold tracking-widest text-brand uppercase">
            Chaves oficiais • Entrega imediata
          </p>
          <h1
            id="hero-titulo"
            className="font-display-heavy text-5xl text-balance sm:text-6xl lg:text-7xl"
          >
            Seu próximo jogo, <span className="text-brand">no volume máximo</span>
          </h1>
          <p className="max-w-md text-base text-muted sm:text-lg">
            PlayStation, Xbox, Nintendo Switch e PC. Pague no Pix com desconto e receba o código na
            hora.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/promocoes">Ver ofertas</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/jogos">Todos os jogos</Link>
            </Button>
          </div>
          <ul className="flex flex-wrap gap-2" aria-label="Plataformas">
            {FAMILY_ORDER.map((f) => (
              <li key={f}>
                <Link
                  href={`/plataforma/${f}`}
                  className="flex h-9 items-center rounded-full border border-border bg-surface/80 px-4 text-sm font-medium text-muted backdrop-blur hover:border-muted hover:text-foreground"
                >
                  {FAMILY_META[f].label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
