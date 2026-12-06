import Image from "next/image";
import { cn } from "@/lib/utils/cn";
import { FAMILY_META } from "../platform-meta";
import type { PlatformFamily } from "../types";

/** Hash simples e estável (FNV-1a) para variar a capa gerada por jogo. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

type Props = {
  slug: string;
  title: string;
  coverUrl: string | null;
  family?: PlatformFamily;
  /** Imagem acima da dobra (hero, página do produto). */
  priority?: boolean;
  sizes?: string;
  className?: string;
};

/**
 * Capa do jogo (proporção 3:4). Sem imagem cadastrada (gift cards, itens novos),
 * gera uma capa tipográfica com a identidade da loja.
 */
export function GameCover({ slug, title, coverUrl, family, priority, sizes, className }: Props) {
  if (coverUrl) {
    return (
      <div className={cn("relative aspect-[3/4] overflow-hidden bg-surface-raised", className)}>
        <Image
          src={coverUrl}
          alt=""
          fill
          priority={priority}
          sizes={sizes ?? "(min-width: 1024px) 240px, 45vw"}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
      </div>
    );
  }

  const h = hash(slug);
  const accent = family ? FAMILY_META[family].accent : "#fcc400";
  const angle = h % 360;
  const x = 20 + (h % 60);
  const starX = 62 + ((h >> 8) % 24);
  const starY = 10 + ((h >> 4) % 22);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "[container-type:inline-size] relative isolate flex aspect-[3/4] flex-col justify-end overflow-hidden bg-surface p-3",
        className,
      )}
      style={{
        backgroundImage: `radial-gradient(120% 80% at ${x}% 0%, ${accent}55, transparent 60%), linear-gradient(${angle}deg, #1c1c1f, #0a0a0b)`,
      }}
    >
      <svg
        viewBox="0 0 24 24"
        className="absolute size-1/3 text-brand opacity-90 drop-shadow-[0_0_18px_rgb(252_196_0/0.55)]"
        style={{ left: `${starX - 16}%`, top: `${starY}%` }}
      >
        <path
          fill="currentColor"
          d="M12 1.5l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.6l-6.4 3.5L7 14l-5.3-5 7.2-.9z"
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 to-transparent" />
      <p className="relative line-clamp-4 font-display-heavy text-[clamp(1rem,11cqw,1.75rem)] text-balance break-words text-white">
        {title}
      </p>
    </div>
  );
}
