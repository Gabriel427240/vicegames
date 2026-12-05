"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { FAMILY_META, FAMILY_ORDER } from "@/features/catalog/platform-meta";
import { priceDisplay } from "@/features/catalog/pricing";
import type { GameCardData } from "@/features/catalog/types";
import { formatBRL } from "@/lib/utils/money";

/** Posição de cada capa no espaço: x/y em % do palco, z em px, giro e altura. */
const SLOTS = [
  { x: 50, y: 50, z: 120, r: -4, h: 62, d: 0 },
  { x: 18, y: 30, z: -60, r: -14, h: 44, d: 1.2 },
  { x: 84, y: 28, z: -20, r: 12, h: 46, d: 0.6 },
  { x: 24, y: 78, z: 30, r: 9, h: 40, d: 2.1 },
  { x: 80, y: 76, z: -90, r: -10, h: 38, d: 1.6 },
  { x: 52, y: 12, z: -200, r: 6, h: 30, d: 2.6 },
];

/**
 * Variante do hero: capas flutuando em 3D (CSS) ao lado da chamada da loja.
 * Cada capa boia em ritmo próprio; o conjunto gira com o ponteiro. Sem WebGL.
 */
export function HeroFloating({ games }: { games: GameCardData[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const items = games.filter((g) => g.coverUrl).slice(0, SLOTS.length);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (reduce.matches || e.pointerType !== "mouse") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--px", `${(e.clientX / window.innerWidth - 0.5) * 2}`);
        el.style.setProperty("--py", `${(e.clientY / window.innerHeight - 0.5) * 2}`);
      });
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <section
      aria-labelledby="hero-titulo"
      className="relative isolate mt-4 overflow-hidden rounded-[1.75rem] border border-white/10 bg-[radial-gradient(80%_100%_at_75%_40%,rgb(139_92_246/0.45),transparent_60%),radial-gradient(50%_70%_at_10%_100%,rgb(255_61_139/0.25),transparent_60%),linear-gradient(180deg,#140e2b,#0c0818)] shadow-[0_30px_80px_-30px_rgb(139_92_246/0.6)]"
    >
      <div className="grid min-h-[38rem] md:grid-cols-[1fr_1.15fr] md:items-center">
        <div className="relative z-10 order-2 flex flex-col gap-5 p-6 sm:p-10 md:order-1">
          <p className="font-display text-sm font-extrabold tracking-widest text-brand uppercase">
            Chaves oficiais • Entrega imediata
          </p>
          <h1
            id="hero-titulo"
            className="font-display-heavy text-5xl text-balance sm:text-6xl lg:text-7xl"
          >
            Seu próximo jogo, <span className="text-neon">no volume máximo</span>
          </h1>
          <p className="max-w-md text-base text-muted sm:text-lg">
            PlayStation, Xbox, Nintendo Switch e PC. Pague no Pix com desconto e receba o código na
            hora.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="shadow-glow">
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
                  className="glass flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium hover:border-brand"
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
        </div>

        {/* Palco com as capas */}
        <div
          ref={stageRef}
          className="relative order-1 h-80 [perspective:1000px] sm:h-[26rem] md:order-2 md:h-full md:min-h-[38rem]"
        >
          <div className="absolute inset-0 [transform-style:preserve-3d] [transform:rotateY(calc(var(--px,0)*12deg))_rotateX(calc(var(--py,0)*-8deg))] transition-transform duration-500 ease-out">
            {items.map((g, i) => {
              const s = SLOTS[i]!;
              const price = priceDisplay(g.priceCents, g.oldPriceCents);
              return (
                <div
                  key={g.slug}
                  className="absolute [transform-style:preserve-3d]"
                  style={{
                    left: `${s.x}%`,
                    top: `${s.y}%`,
                    height: `${s.h}%`,
                    aspectRatio: "3 / 4",
                    transform: `translate(-50%,-50%) translateZ(${s.z}px) rotate(${s.r}deg)`,
                    zIndex: Math.round(s.z + 300),
                  }}
                >
                  <div
                    className="h-full w-full animate-[float_6s_ease-in-out_infinite]"
                    style={{ animationDelay: `-${s.d}s` }}
                  >
                    <Link
                      href={`/jogo/${g.slug}`}
                      aria-label={`${g.title}, ${formatBRL(price.pixCents)} no Pix`}
                      className="group relative block h-full w-full overflow-hidden rounded-xl border border-white/20 shadow-[0_30px_60px_-15px_rgb(0_0_0/0.85)] transition-[transform,box-shadow] duration-300 hover:[transform:translateZ(60px)_scale(1.06)] hover:shadow-[0_0_50px_-5px_rgb(252_196_0/0.7)] focus-visible:[transform:translateZ(60px)_scale(1.06)]"
                    >
                      <Image
                        src={g.coverUrl!}
                        alt=""
                        fill
                        priority={i === 0}
                        sizes="(min-width: 768px) 260px, 40vw"
                        className="object-cover"
                      />
                      <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgb(255_255_255/0.2)_50%,transparent_65%)]" />
                      <span className="absolute inset-x-0 bottom-0 translate-y-full bg-black/80 p-2 text-center font-display text-lg font-extrabold text-brand backdrop-blur transition-transform duration-300 group-hover:translate-y-0 group-focus-visible:translate-y-0">
                        {formatBRL(price.pixCents)} no Pix
                      </span>
                      {price.discount > 0 && (
                        <span className="absolute top-2 left-2 rounded-sm bg-brand px-1.5 py-0.5 font-display text-sm font-extrabold text-brand-foreground italic">
                          -{price.discount}%
                        </span>
                      )}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="absolute bottom-[6%] left-1/2 h-12 w-2/3 -translate-x-1/2 rounded-[50%] bg-brand/20 blur-3xl"
          />
        </div>
      </div>
    </section>
  );
}
