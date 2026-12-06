import { Flame, Rocket } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { AccountButton } from "@/features/auth/components/account-button";
import { CartButton } from "@/features/cart/components/cart-button";
import { FAMILY_META, FAMILY_ORDER } from "@/features/catalog/platform-meta";
import { SearchBox } from "./search-box";

/** Promoções e pré-venda também ficam à direita do cabeçalho no desktop. */
const extraLinks = [
  { href: "/promocoes", label: "Promoções", mobileOnly: true },
  { href: "/pre-venda", label: "Pré-venda", mobileOnly: true },
  { href: "/jogos", label: "Todos os jogos", mobileOnly: false },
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
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-2 sm:px-6">
        {/* Esquerda: busca (desktop) */}
        <div className="hidden min-w-0 md:block">
          <SearchBox className="max-w-sm" />
        </div>

        {/* Centro: logo */}
        <Link href="/" className="col-start-2 shrink-0" aria-label="Vice Games, página inicial">
          <Image
            src="/logo/vice-games.png"
            alt="Vice Games"
            width={800}
            height={492}
            priority
            sizes="112px"
            className="h-12 w-auto sm:h-16"
          />
        </Link>

        {/* Direita: atalhos de compra (desktop), conta e carrinho */}
        <div className="col-start-3 flex items-center justify-end gap-2">
          <Link
            href="/promocoes"
            className="hidden h-11 items-center gap-2 rounded-full lg:flex border border-brand/50 px-4 font-display text-base font-bold text-brand uppercase transition-colors hover:bg-brand hover:text-brand-foreground"
          >
            <Flame className="size-4" aria-hidden="true" />
            Promoções
          </Link>
          <Link
            href="/pre-venda"
            className="hidden h-11 items-center gap-2 rounded-full lg:flex border border-white/15 px-4 font-display text-base font-bold uppercase transition-colors hover:border-white/40"
          >
            <Rocket className="size-4" aria-hidden="true" />
            Pré-venda
          </Link>
          <AccountButton />
          <CartButton />
        </div>

        {/* Celular: busca em largura total, logo abaixo do logo */}
        <div className="col-span-3 md:hidden">
          <SearchBox className="w-full" />
        </div>
      </div>
      <nav aria-label="Categorias" className="border-t border-border/60">
        <ul className="mx-auto flex max-w-7xl [scrollbar-width:none] md:justify-center gap-1 overflow-x-auto px-2 sm:px-4 [&::-webkit-scrollbar]:hidden">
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
            <li key={l.href} className={l.mobileOnly ? "shrink-0 lg:hidden" : "shrink-0"}>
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
