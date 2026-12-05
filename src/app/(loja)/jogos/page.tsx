import type { Metadata } from "next";
import { CatalogView } from "@/features/catalog/components/catalog-view";
import { PageTitle } from "@/features/catalog/components/page-title";
import { parseFilters } from "@/features/catalog/filters";

export const metadata: Metadata = {
  title: "Todos os jogos",
  description: "Catálogo completo de jogos digitais para PlayStation, Xbox, Nintendo Switch e PC.",
};

export default async function JogosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseFilters(await searchParams);
  return (
    <>
      <PageTitle eyebrow="Catálogo" title="Todos os jogos" />
      <CatalogView basePath="/jogos" filters={filters} />
    </>
  );
}
