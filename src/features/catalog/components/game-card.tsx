import Link from "next/link";
import { TiltCard } from "@/components/motion/tilt-card";
import { cn } from "@/lib/utils/cn";
import { familiesOf, FAMILY_META } from "../platform-meta";
import { priceDisplay } from "../pricing";
import type { GameCardData } from "../types";
import { GameCover } from "./game-cover";
import { DiscountBadge, PriceTag } from "./price-tag";

type Props = {
  game: GameCardData;
  /** Posição no ranking (vitrine "Maiores descontos"). */
  rank?: number;
  priority?: boolean;
  className?: string;
};

export function GameCard({ game, rank, priority, className }: Props) {
  const families = familiesOf(game.platforms);
  const { discount } = priceDisplay(game.priceCents, game.oldPriceCents);

  return (
    <article className={cn("group relative", className)}>
      <TiltCard className="overflow-hidden rounded-2xl border border-white/10 bg-surface/70 backdrop-blur transition-[border-color,box-shadow] duration-300 group-hover:border-brand/60 group-hover:shadow-glow">
        <div className="relative">
          <GameCover
            slug={game.slug}
            title={game.title}
            coverUrl={game.coverUrl}
            family={families[0]}
            priority={priority}
          />
          <div className="absolute top-2 left-2 flex flex-wrap gap-1">
            <DiscountBadge percent={discount} />
            {game.flashEndsAt && (
              <span className="rounded-sm bg-danger px-1.5 py-0.5 font-display text-sm font-extrabold text-white uppercase italic">
                Relâmpago
              </span>
            )}
            {game.preorder && (
              <span className="rounded-sm bg-info px-1.5 py-0.5 font-display text-sm font-extrabold text-black uppercase italic">
                Pré-venda
              </span>
            )}
          </div>
          {rank !== undefined && (
            <span
              aria-hidden="true"
              className="absolute right-2 bottom-1 font-display-heavy text-6xl text-white/90 [-webkit-text-stroke:2px_#000]"
            >
              {rank}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2 p-3">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm leading-5 font-semibold">
            <Link
              href={`/jogo/${game.slug}`}
              className="after:absolute after:inset-0 after:z-10 focus-visible:outline-none after:focus-visible:rounded-lg after:focus-visible:outline-2 after:focus-visible:outline-brand"
            >
              {rank !== undefined && <span className="sr-only">{rank}º lugar: </span>}
              {game.title}
            </Link>
          </h3>
          <p className="flex flex-wrap gap-1" aria-label="Plataformas">
            {families.map((f) => (
              <span
                key={f}
                className="rounded-sm border border-border px-1.5 py-0.5 text-[11px] font-medium text-muted"
              >
                {FAMILY_META[f].label}
              </span>
            ))}
          </p>
          <PriceTag priceCents={game.priceCents} oldPriceCents={game.oldPriceCents} />
        </div>
      </TiltCard>
    </article>
  );
}
