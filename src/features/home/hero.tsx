"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { familiesOf, FAMILY_META } from "@/features/catalog/platform-meta";
import { priceDisplay } from "@/features/catalog/pricing";
import type { GameCardData } from "@/features/catalog/types";
import { cn } from "@/lib/utils/cn";
import { formatBRL } from "@/lib/utils/money";

const AUTOPLAY_MS = 7000;

/**
 * Hero da home: carrossel de jogos em destaque.
 * Fundo com a arte larga do jogo ativo; à direita, as capas numa fila 3D (CSS, sem WebGL)
 * que segue o ponteiro. Troca sozinho a cada 7 s, pausa com mouse/foco em cima,
 * aba escondida ou `prefers-reduced-motion`.
 */
export function Hero({ games }: { games: GameCardData[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const count = games.length;

  const go = useCallback((i: number) => setActive(((i % count) + count) % count), [count]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (paused || reduced || count < 2) return;
    const id = globalThis.setTimeout(() => {
      if (document.visibilityState === "visible") go(active + 1);
    }, AUTOPLAY_MS);
    return () => globalThis.clearTimeout(id);
  }, [active, paused, reduced, count, go]);

  // Parallax da fila de capas: só ponteiro fino, via variáveis CSS (sem re-render).
  const onPointerMove = (e: React.PointerEvent) => {
    const el = stageRef.current;
    if (!el || reduced || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    el.style.setProperty("--px", `${((e.clientX - r.left) / r.width - 0.5) * 2}`);
    el.style.setProperty("--py", `${((e.clientY - r.top) / r.height - 0.5) * 2}`);
  };

  if (!count) return <HeroEmpty />;
  const game = games[active]!;
  const price = priceDisplay(game.priceCents, game.oldPriceCents);
  const families = familiesOf(game.platforms);

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Jogos em destaque"
      onPointerMove={onPointerMove}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
      className="relative isolate mt-4 overflow-hidden rounded-[1.75rem] border border-white/10 bg-surface shadow-[0_30px_80px_-30px_rgb(139_92_246/0.6)]"
    >
      {/* Fundo: arte do jogo ativo com zoom lento */}
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className="hero-parallax absolute inset-x-0 -top-[20%] bottom-0">
          {games.map((g, i) => {
            const src = g.artUrl ?? g.coverUrl;
            if (!src) return null;
            return (
              <Image
                key={g.slug}
                src={src}
                alt=""
                fill
                priority={i === 0}
                loading={i === 0 ? undefined : "lazy"}
                sizes="(min-width: 1280px) 1280px, 100vw"
                className={cn(
                  "object-cover transition-[opacity,transform] duration-[1200ms] ease-out",
                  g.artUrl ? "object-[70%_center]" : "scale-125 blur-2xl",
                  i === active ? "scale-105 opacity-100" : "scale-100 opacity-0",
                )}
              />
            );
          })}
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(12_8_24/0.96)_0%,rgb(12_8_24/0.82)_38%,rgb(12_8_24/0.25)_70%,rgb(12_8_24/0.55)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgb(12_8_24/0.95),transparent_45%)]" />
        <div className="absolute -bottom-24 left-1/3 h-48 w-2/3 rounded-full bg-violet/40 blur-3xl" />
      </div>

      <div className="grid min-h-[36rem] gap-6 p-5 sm:p-10 md:min-h-[34rem] md:grid-cols-[1fr_1fr] md:items-center">
        {/* Texto do jogo ativo */}
        <div
          key={game.slug}
          aria-live={paused || reduced ? "polite" : "off"}
          className="order-2 flex animate-[hero-in_600ms_ease-out] flex-col gap-4 md:order-1"
        >
          <div className="flex flex-wrap items-center gap-2">
            {game.flashEndsAt ? (
              <Tag className="bg-danger text-white">Oferta relâmpago</Tag>
            ) : game.preorder ? (
              <Tag className="bg-info text-black">Pré-venda</Tag>
            ) : (
              <Tag className="bg-white/10 text-white">Em destaque</Tag>
            )}
            {price.discount > 0 && (
              <Tag className="bg-brand text-brand-foreground">-{price.discount}%</Tag>
            )}
          </div>

          <h1 className="font-display-heavy text-5xl text-balance drop-shadow-[0_4px_24px_rgb(0_0_0/0.6)] sm:text-6xl lg:text-7xl">
            {game.title}
          </h1>

          <ul className="flex flex-wrap gap-2" aria-label="Plataformas">
            {families.map((f) => (
              <li
                key={f}
                className="flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 text-sm font-medium backdrop-blur"
              >
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full"
                  style={{ background: FAMILY_META[f].accent }}
                />
                {FAMILY_META[f].label}
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
            <div>
              {price.oldCents && (
                <p className="text-sm text-muted line-through">{formatBRL(price.oldCents)}</p>
              )}
              <p className="font-display-heavy text-5xl text-brand not-italic">
                {formatBRL(price.pixCents)}
                <span className="ml-2 font-sans text-base font-semibold tracking-normal text-white normal-case">
                  no Pix
                </span>
              </p>
            </div>
            <p className="pb-1 text-sm text-muted">
              ou {price.installments.count}x de {formatBRL(price.installments.valueCents)} sem juros
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="shadow-glow">
              <Link href={`/jogo/${game.slug}`}>Comprar agora</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/promocoes">Ver ofertas</Link>
            </Button>
          </div>
        </div>

        {/* Fila 3D de capas */}
        <div
          ref={stageRef}
          className="relative order-1 h-64 [perspective:1100px] sm:h-80 md:order-2 md:h-[26rem]"
        >
          <div className="absolute inset-0 [transform-style:preserve-3d] [transform:rotateY(calc(var(--px,0)*-8deg))_rotateX(calc(var(--py,0)*5deg))] transition-transform duration-300 ease-out">
            {games.map((g, i) => {
              let offset = i - active;
              if (offset > count / 2) offset -= count;
              if (offset < -count / 2) offset += count;
              const abs = Math.abs(offset);
              const visible = abs <= 2;
              return (
                <button
                  key={g.slug}
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={() => go(i)}
                  className={cn(
                    "absolute top-1/2 left-1/2 aspect-[3/4] h-[92%] overflow-hidden rounded-xl border border-white/15 bg-surface-raised shadow-[0_25px_60px_-15px_rgb(0_0_0/0.8)] transition-[transform,opacity,filter] duration-700 ease-[cubic-bezier(.2,.8,.2,1)]",
                    offset === 0 && "ring-2 ring-brand/80 shadow-[0_0_60px_-10px_rgb(252_196_0/0.6)]",
                    !visible && "pointer-events-none",
                  )}
                  style={{
                    transform: `translate(-50%,-50%) translateX(${offset * 58}%) translateZ(${-abs * 160}px) rotateY(${offset * -24}deg)`,
                    opacity: visible ? 1 - abs * 0.22 : 0,
                    filter: offset === 0 ? "none" : `brightness(${0.75 - abs * 0.1})`,
                    zIndex: 10 - abs,
                  }}
                >
                  {g.coverUrl ? (
                    <Image
                      src={g.coverUrl}
                      alt=""
                      fill
                      priority={abs === 0 && i === 0}
                      sizes="(min-width: 768px) 320px, 45vw"
                      className="object-cover"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-end p-3 font-display-heavy text-2xl">
                      {g.title}
                    </span>
                  )}
                  <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_40%,rgb(255_255_255/0.18)_50%,transparent_60%)]" />
                </button>
              );
            })}
          </div>
          {/* Reflexo de palco */}
          <div
            aria-hidden="true"
            className="absolute -bottom-6 left-1/2 h-10 w-3/4 -translate-x-1/2 rounded-[50%] bg-brand/25 blur-2xl"
          />
        </div>
      </div>

      {/* Navegação */}
      {count > 1 && (
        <div className="relative flex items-center gap-3 border-t border-white/10 bg-black/30 px-5 py-3 backdrop-blur sm:px-10">
          <button
            type="button"
            onClick={() => go(active - 1)}
            aria-label="Destaque anterior"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-white/15 hover:border-brand hover:text-brand"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <ol className="flex min-w-0 flex-1 gap-2" aria-label="Escolher destaque">
            {games.map((g, i) => (
              <li key={g.slug} className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === active ? "true" : undefined}
                  aria-label={`${i + 1} de ${count}: ${g.title}`}
                  className="group flex h-11 w-full flex-col justify-center gap-1.5 text-left"
                >
                  <span className="relative block h-1 w-full overflow-hidden rounded-full bg-white/15">
                    <span
                      key={i === active ? `${active}-${paused}` : undefined}
                      className={cn(
                        "absolute inset-y-0 left-0 rounded-full bg-brand",
                        i === active
                          ? paused || reduced
                            ? "w-full"
                            : "w-0 animate-[hero-progress_7000ms_linear_forwards]"
                          : "w-0",
                      )}
                    />
                  </span>
                  <span
                    className={cn(
                      "hidden truncate text-xs font-medium lg:block",
                      i === active ? "text-white" : "text-muted group-hover:text-white",
                    )}
                  >
                    {g.title}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => go(active + 1)}
            aria-label="Próximo destaque"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-white/15 hover:border-brand hover:text-brand"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}

function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "rounded-sm px-2 py-0.5 font-display text-sm font-extrabold uppercase italic",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Sem catálogo (banco vazio): chamada simples para a loja. */
function HeroEmpty() {
  return (
    <section className="glass relative mt-4 overflow-hidden rounded-[1.75rem] p-8 sm:p-14">
      <p className="font-display text-sm font-extrabold tracking-widest text-brand uppercase">
        Chaves oficiais • Entrega imediata
      </p>
      <h1 className="mt-3 font-display-heavy text-5xl sm:text-7xl">
        Seu próximo jogo, <span className="text-neon">no volume máximo</span>
      </h1>
      <div className="mt-6 flex gap-3">
        <Button asChild size="lg">
          <Link href="/jogos">Ver jogos</Link>
        </Button>
      </div>
    </section>
  );
}
