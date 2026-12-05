import Link from "next/link";
import { FAMILY_META, FAMILY_ORDER } from "@/features/catalog/platform-meta";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div className="flex flex-col gap-2">
          <p className="font-display-heavy text-2xl">
            Vice <span className="text-brand">Games</span>
          </p>
          <p className="max-w-xs text-sm text-muted">
            Chaves e códigos oficiais, de distribuidores autorizados. Pague no Pix ou no cartão e
            receba na hora.
          </p>
        </div>
        <nav aria-label="Plataformas" className="flex flex-col gap-2 text-sm">
          <p className="font-semibold">Plataformas</p>
          {FAMILY_ORDER.map((f) => (
            <Link key={f} href={`/plataforma/${f}`} className="text-muted hover:text-foreground">
              {FAMILY_META[f].label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Loja" className="flex flex-col gap-2 text-sm">
          <p className="font-semibold">Loja</p>
          <Link href="/jogos" className="text-muted hover:text-foreground">
            Todos os jogos
          </Link>
          <Link href="/promocoes" className="text-muted hover:text-foreground">
            Promoções
          </Link>
          <Link href="/pre-venda" className="text-muted hover:text-foreground">
            Pré-venda
          </Link>
        </nav>
      </div>
      <p className="border-t border-border px-4 py-4 text-center text-xs text-subtle">
        © {new Date().getFullYear()} Vice Games. Marcas e jogos citados pertencem aos seus
        respectivos donos.
      </p>
    </footer>
  );
}
