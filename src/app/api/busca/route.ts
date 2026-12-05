import { NextResponse, type NextRequest } from "next/server";
import { suggest } from "@/features/catalog/queries";

/** Sugestões do autocomplete. Cacheado na borda por 60 s. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const items = await suggest(q.trim().toLowerCase().slice(0, 60));
  return NextResponse.json(
    { items },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
