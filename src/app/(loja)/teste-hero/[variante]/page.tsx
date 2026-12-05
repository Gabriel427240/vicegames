import { notFound } from "next/navigation";
import { HomeView, type HeroVariant } from "@/features/home/home-view";

/** Prévia temporária das variantes do hero da home. Apagar depois da escolha. */
export const revalidate = 300;
export const metadata = { robots: { index: false } };

const VARIANTS: HeroVariant[] = ["destaques", "flutuante", "limpo"];

export function generateStaticParams() {
  return VARIANTS.map((variante) => ({ variante }));
}

export default async function TesteHero({ params }: { params: Promise<{ variante: string }> }) {
  const { variante } = await params;
  if (!VARIANTS.includes(variante as HeroVariant)) notFound();
  return <HomeView variant={variante as HeroVariant} />;
}
