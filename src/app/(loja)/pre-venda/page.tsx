import type { Metadata } from "next";
import { CatalogView } from "@/features/catalog/components/catalog-view";
import { PageTitle } from "@/features/catalog/components/page-title";
import { parseFilters } from "@/features/catalog/filters";

export const metadata: Metadata = {
  title: "Pré-venda",
  description: "Garanta os próximos lançamentos e receba o código no dia.",
};

export default async function PreVendaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = parseFilters(await searchParams);
  const filters = { ...parsed, preVenda: true, ordem: parsed.ordem ?? "lancamento" } as const;
  return (
    <>
      <PageTitle
        eyebrow="Pré-venda"
        title="Próximos lançamentos"
        description="Compre agora e receba o código no dia do lançamento."
      />
      <CatalogView
        basePath="/pre-venda"
        filters={filters}
        locked={["preVenda", "ofertas"]}
        emptyText="Nenhuma pré-venda aberta no momento."
      />
    </>
  );
}
