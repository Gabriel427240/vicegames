import type { Metadata } from "next";
import { CatalogView } from "@/features/catalog/components/catalog-view";
import { PageTitle } from "@/features/catalog/components/page-title";
import { parseFilters } from "@/features/catalog/filters";

export const metadata: Metadata = {
  title: "Promoções",
  description: "Jogos digitais com desconto e ofertas relâmpago.",
};

export default async function PromocoesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = parseFilters(await searchParams);
  const filters = { ...parsed, ofertas: true, ordem: parsed.ordem ?? "desconto" } as const;
  return (
    <>
      <PageTitle
        eyebrow="Promoções"
        title="Ofertas e descontos"
        description="Os maiores descontos primeiro. Ofertas relâmpago têm tempo contado."
      />
      <CatalogView
        basePath="/promocoes"
        filters={filters}
        locked={["ofertas"]}
        emptyText="Nenhuma promoção ativa agora. Volte em breve."
      />
    </>
  );
}
