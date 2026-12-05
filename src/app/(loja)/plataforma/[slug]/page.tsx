import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/features/catalog/components/catalog-view";
import { PageTitle } from "@/features/catalog/components/page-title";
import { parseFilters } from "@/features/catalog/filters";
import { FAMILY_META, FAMILY_ORDER } from "@/features/catalog/platform-meta";
import { isFamily } from "@/features/catalog/queries";

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return FAMILY_ORDER.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  if (!isFamily(slug)) return {};
  const { label } = FAMILY_META[slug];
  return {
    title: `Jogos de ${label}`,
    description: `Chaves e códigos oficiais de ${label} com entrega imediata. Pague no Pix ou no cartão.`,
  };
}

export default async function PlataformaPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  if (!isFamily(slug)) notFound();
  const filters = { ...parseFilters(await searchParams), plataforma: slug };
  const { label } = FAMILY_META[slug];

  return (
    <>
      <PageTitle
        eyebrow="Plataforma"
        title={label}
        description={`Jogos, gift cards e assinaturas de ${label}, com código oficial entregue na hora.`}
      />
      <CatalogView basePath={`/plataforma/${slug}`} filters={filters} locked={["plataforma"]} />
    </>
  );
}
