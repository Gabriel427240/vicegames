export type PlatformFamily = "playstation" | "xbox" | "nintendo" | "pc";

export type PlatformRef = {
  slug: string;
  name: string;
  family: PlatformFamily;
  sortOrder: number;
};

/** Um jogo resumido para cards e listas: menor preço entre as plataformas filtradas. */
export type GameCardData = {
  slug: string;
  title: string;
  coverUrl: string | null;
  /** Arte larga (16:5) para banners e hero. */
  artUrl: string | null;
  releaseDate: string | null;
  priceCents: number;
  oldPriceCents: number | null;
  preorder: boolean;
  /** Fim da oferta relâmpago ativa (ISO), se houver. */
  flashEndsAt: string | null;
  platforms: PlatformRef[];
};

export type ProductOffer = {
  id: string;
  platform: PlatformRef;
  type: "key" | "gift_card" | "subscription";
  region: string;
  edition: string | null;
  priceCents: number;
  oldPriceCents: number | null;
  preorder: boolean;
  flashEndsAt: string | null;
  /** Há chave livre para venda (pré-venda sempre conta como disponível). */
  inStock: boolean;
};

export type GameDetail = {
  slug: string;
  title: string;
  description: string | null;
  franchise: string | null;
  releaseDate: string | null;
  coverUrl: string | null;
  gallery: string[];
  trailerUrl: string | null;
  ageRating: string | null;
  genres: { slug: string; name: string }[];
  offers: ProductOffer[];
};

export type Genre = { slug: string; name: string };

export type CatalogSort = "destaque" | "menor-preco" | "maior-preco" | "desconto" | "lancamento";

export type CatalogFilters = {
  /** Família (playstation, xbox, nintendo, pc) ou slug de plataforma (ps5, steam...). */
  plataforma?: string;
  genero?: string;
  q?: string;
  /** Só com desconto. */
  ofertas?: boolean;
  preVenda?: boolean;
  /** Preço máximo em centavos. */
  precoMax?: number;
  ordem?: CatalogSort;
  pagina?: number;
};

export type CatalogPage = {
  items: GameCardData[];
  total: number;
  page: number;
  pageSize: number;
};
