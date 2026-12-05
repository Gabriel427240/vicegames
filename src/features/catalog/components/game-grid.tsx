import Link from "next/link";
import { cn } from "@/lib/utils/cn";
import type { GameCardData } from "../types";
import { GameCard } from "./game-card";

export function GameGrid({ games, className }: { games: GameCardData[]; className?: string }) {
  return (
    <ul
      className={cn(
        "reveal-stagger grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5",
        className,
      )}
    >
      {games.map((g, i) => (
        <li key={g.slug}>
          <GameCard game={g} priority={i < 2} />
        </li>
      ))}
    </ul>
  );
}

/** Vitrine horizontal: rolagem com encaixe no celular, grade no desktop. */
export function Shelf({
  title,
  eyebrow,
  href,
  games,
  ranked = false,
  aside,
}: {
  title: string;
  eyebrow?: string;
  href?: string;
  games: GameCardData[];
  ranked?: boolean;
  aside?: React.ReactNode;
}) {
  if (!games.length) return null;
  const id = `vitrine-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <div className="reveal flex items-end justify-between gap-4">
        <div>
          {eyebrow && (
            <p className="font-display text-sm font-extrabold tracking-widest text-brand uppercase">
              {eyebrow}
            </p>
          )}
          <h2 id={id} className="font-display-heavy text-3xl sm:text-4xl">
            {title}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          {aside}
          {href && (
            <Link
              href={href}
              className="text-sm font-semibold text-muted underline-offset-4 hover:text-foreground hover:underline"
            >
              Ver todos
            </Link>
          )}
        </div>
      </div>
      <ul className="reveal-stagger -mx-4 flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4 xl:grid-cols-5 [&::-webkit-scrollbar]:hidden">
        {games.map((g, i) => (
          <li
            key={g.slug}
            className={cn(
              "w-[44vw] max-w-56 shrink-0 snap-start sm:w-auto sm:max-w-none",
              i >= 5 && "xl:hidden",
            )}
          >
            <GameCard game={g} rank={ranked ? i + 1 : undefined} />
          </li>
        ))}
      </ul>
    </section>
  );
}
