import type { CatalogFilters, CatalogSort } from "./types";

/** Filtros do catálogo vivem na URL (compartilháveis e funcionam sem JavaScript). */

export const SORT_OPTIONS: { value: CatalogSort; label: string }[] = [
  { value: "destaque", label: "Destaques" },
  { value: "menor-preco", label: "Menor preço" },
  { value: "maior-preco", label: "Maior preço" },
  { value: "desconto", label: "Maior desconto" },
  { value: "lancamento", label: "Lançamentos" },
];

export const PRICE_OPTIONS: { value: number; label: string }[] = [
  { value: 5_000, label: "Até R$ 50" },
  { value: 10_000, label: "Até R$ 100" },
  { value: 20_000, label: "Até R$ 200" },
  { value: 30_000, label: "Até R$ 300" },
];

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  const trimmed = v?.trim();
  return trimmed ? trimmed : undefined;
}

const SLUG = /^[a-z0-9-]{1,40}$/;

export function parseFilters(params: RawParams): CatalogFilters {
  const plataforma = first(params.plataforma);
  const genero = first(params.genero);
  const ordem = first(params.ordem);
  const precoMax = Number(first(params.preco));
  const pagina = Number(first(params.pagina));
  const q = first(params.q)?.slice(0, 80);

  return {
    plataforma: plataforma && SLUG.test(plataforma) ? plataforma : undefined,
    genero: genero && SLUG.test(genero) ? genero : undefined,
    q,
    ofertas: first(params.ofertas) === "1" || undefined,
    preVenda: first(params.prevenda) === "1" || undefined,
    precoMax: PRICE_OPTIONS.some((o) => o.value === precoMax) ? precoMax : undefined,
    ordem: SORT_OPTIONS.some((o) => o.value === ordem) ? (ordem as CatalogSort) : undefined,
    pagina: Number.isInteger(pagina) && pagina > 1 && pagina <= 500 ? pagina : undefined,
  };
}

/** Monta a query string de volta, sem os valores padrão. */
export function filtersToQuery(filters: CatalogFilters): string {
  const p = new URLSearchParams();
  if (filters.q) p.set("q", filters.q);
  if (filters.plataforma) p.set("plataforma", filters.plataforma);
  if (filters.genero) p.set("genero", filters.genero);
  if (filters.precoMax) p.set("preco", String(filters.precoMax));
  if (filters.ofertas) p.set("ofertas", "1");
  if (filters.preVenda) p.set("prevenda", "1");
  if (filters.ordem && filters.ordem !== "destaque") p.set("ordem", filters.ordem);
  if (filters.pagina && filters.pagina > 1) p.set("pagina", String(filters.pagina));
  const s = p.toString();
  return s ? `?${s}` : "";
}
