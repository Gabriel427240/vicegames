import { SearchX } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { filtersToQuery, PRICE_OPTIONS, SORT_OPTIONS } from "../filters";
import { FAMILY_META, FAMILY_ORDER } from "../platform-meta";
import { getGenres, getPlatforms, listGames } from "../queries";
import type { CatalogFilters } from "../types";
import { AutoSubmit } from "./auto-submit";
import { GameGrid } from "./game-grid";

type Props = {
  /** Caminho da página, para os links de paginação e o formulário. */
  basePath: string;
  filters: CatalogFilters;
  /** Filtros fixos da página (ex.: a plataforma em /plataforma/xbox). Não aparecem no formulário. */
  locked?: (keyof CatalogFilters)[];
  emptyText?: string;
};

const selectClass =
  "h-11 w-full rounded-md border border-border bg-surface px-3 text-sm text-foreground hover:border-muted";

/**
 * Catálogo com filtros na URL. O formulário é GET: funciona sem JavaScript;
 * com JavaScript, cada mudança envia sozinha (AutoSubmit).
 */
export async function CatalogView({ basePath, filters, locked = [], emptyText }: Props) {
  const [result, platforms, genres] = await Promise.all([
    listGames(filters),
    getPlatforms(),
    getGenres(),
  ]);
  const show = (key: keyof CatalogFilters) => !locked.includes(key);
  const pages = Math.ceil(result.total / result.pageSize);

  return (
    <div className="flex flex-col gap-6">
      <details
        className="group rounded-lg border border-border bg-surface md:open:bg-transparent"
        open
      >
        <summary className="flex h-12 cursor-pointer items-center justify-between px-4 font-display text-lg font-extrabold uppercase italic md:hidden">
          Filtros
          <span className="text-sm text-muted not-italic group-open:hidden">mostrar</span>
          <span className="hidden text-sm text-muted not-italic group-open:inline">esconder</span>
        </summary>
        <form
          action={basePath}
          method="get"
          className="grid grid-cols-2 gap-3 p-4 pt-0 md:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] md:p-0"
        >
          <AutoSubmit />
          {filters.q && <input type="hidden" name="q" value={filters.q} />}
          {show("plataforma") && (
            <label className="flex flex-col gap-1 text-xs font-medium text-muted">
              Plataforma
              <select
                name="plataforma"
                defaultValue={filters.plataforma ?? ""}
                className={selectClass}
              >
                <option value="">Todas</option>
                {FAMILY_ORDER.map((f) => (
                  <optgroup key={f} label={FAMILY_META[f].label}>
                    <option value={f}>Todo {FAMILY_META[f].label}</option>
                    {platforms
                      .filter((p) => p.family === f)
                      .map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {p.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
          )}
          {show("genero") && (
            <label className="flex flex-col gap-1 text-xs font-medium text-muted">
              Gênero
              <select name="genero" defaultValue={filters.genero ?? ""} className={selectClass}>
                <option value="">Todos</option>
                {genres.map((g) => (
                  <option key={g.slug} value={g.slug}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="flex flex-col gap-1 text-xs font-medium text-muted">
            Preço
            <select name="preco" defaultValue={filters.precoMax ?? ""} className={selectClass}>
              <option value="">Qualquer</option>
              {PRICE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted">
            Ordenar por
            <select name="ordem" defaultValue={filters.ordem ?? "destaque"} className={selectClass}>
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          {show("ofertas") && (
            <label className="flex h-11 cursor-pointer items-center gap-2 self-end rounded-md border border-border bg-surface px-3 text-sm hover:border-muted">
              <input
                type="checkbox"
                name="ofertas"
                value="1"
                defaultChecked={filters.ofertas}
                className="size-4 accent-brand"
              />
              Só com desconto
            </label>
          )}
          <noscript>
            <Button type="submit" className="w-full self-end">
              Filtrar
            </Button>
          </noscript>
        </form>
      </details>

      <p className="text-sm text-muted" role="status">
        {result.total === 1 ? "1 jogo encontrado" : `${result.total} jogos encontrados`}
      </p>

      {result.items.length ? (
        <GameGrid games={result.items} />
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-6 py-16 text-center">
          <SearchX className="size-10 text-subtle" aria-hidden="true" />
          <p className="font-display text-2xl font-extrabold uppercase italic">Nada por aqui</p>
          <p className="max-w-sm text-sm text-muted">
            {emptyText ?? "Nenhum jogo combina com esses filtros. Tente tirar algum."}
          </p>
          <Button asChild variant="secondary" size="sm">
            <Link href={basePath}>Limpar filtros</Link>
          </Button>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Paginação" className="flex items-center justify-center gap-3">
          {result.page > 1 && (
            <Button asChild variant="secondary">
              <Link href={`${basePath}${filtersToQuery({ ...filters, pagina: result.page - 1 })}`}>
                Anterior
              </Link>
            </Button>
          )}
          <span className="text-sm text-muted">
            Página {result.page} de {pages}
          </span>
          {result.page < pages && (
            <Button asChild variant="secondary">
              <Link href={`${basePath}${filtersToQuery({ ...filters, pagina: result.page + 1 })}`}>
                Próxima
              </Link>
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}
