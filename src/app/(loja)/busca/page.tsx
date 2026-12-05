import type { Metadata } from "next";
import { CatalogView } from "@/features/catalog/components/catalog-view";
import { PageTitle } from "@/features/catalog/components/page-title";
import { parseFilters } from "@/features/catalog/filters";

export const metadata: Metadata = { title: "Busca", robots: { index: false } };

export default async function BuscaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseFilters(await searchParams);
  return (
    <>
      <PageTitle
        eyebrow="Busca"
        title={filters.q ? `Resultados para “${filters.q}”` : "Buscar jogos"}
      />
      <CatalogView
        basePath="/busca"
        filters={filters}
        emptyText="Não achamos nada com esse nome. Confira a grafia ou tente uma palavra só."
      />
    </>
  );
}
