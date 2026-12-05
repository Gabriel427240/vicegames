import Image from "next/image";
import Link from "next/link";
import { FAMILY_META, FAMILY_ORDER } from "@/features/catalog/platform-meta";
import { SearchBox } from "./search-box";

const extraLinks = [
  { href: "/promocoes", label: "Promoções" },
  { href: "/pre-venda", label: "Pré-venda" },
  { href: "/jogos", label: "Todos os jogos" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-brand focus:px-3 focus:py-2 focus:text-brand-foreground"
      >
        Pular para o conteúdo
      </a>
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2 sm:px-6">
        <Link href="/" className="shrink-0">
          <Image
            src="/logo/vice-games.png"
            alt="Vice Games"
            width={800}
            height={492}
            priority
            sizes="96px"
            className="h-12 w-auto sm:h-14"
          />
        </Link>
        <SearchBox className="min-w-0 flex-1 md:max-w-xl" />
      </div>
      <nav aria-label="Categorias" className="border-t border-border/60">
        <ul className="mx-auto flex max-w-7xl [scrollbar-width:none] gap-1 overflow-x-auto px-2 sm:px-4 [&::-webkit-scrollbar]:hidden">
          {FAMILY_ORDER.map((f) => (
            <li key={f} className="shrink-0">
              <Link
                href={`/plataforma/${f}`}
                className="flex h-11 items-center px-3 font-display text-base font-bold tracking-wide whitespace-nowrap text-muted uppercase hover:text-foreground"
              >
                {FAMILY_META[f].label}
              </Link>
            </li>
          ))}
          {extraLinks.map((l) => (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                className="flex h-11 items-center px-3 font-display text-base font-bold tracking-wide whitespace-nowrap text-muted uppercase hover:text-foreground"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
