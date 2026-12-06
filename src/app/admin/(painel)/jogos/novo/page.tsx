import { sql } from "drizzle-orm";
import Link from "next/link";
import { withDb } from "@/db";
import { GameForm } from "@/features/admin/components/game-form";
import { AdminTitle, Card } from "@/features/admin/ui";

export const metadata = { title: "Novo jogo" };
export const dynamic = "force-dynamic";

export default async function NovoJogo() {
  const genres = ((await withDb((db) => db.execute(sql`select slug, name from genres order by name`))) ??
    []) as unknown as { slug: string; name: string }[];
  return (
    <>
      <Link href="/admin/jogos" className="text-sm text-muted hover:text-foreground">
        ← Jogos
      </Link>
      <AdminTitle title="Novo jogo" />
      <Card>
        <GameForm
          genres={genres}
          game={{ title: "", slug: "", description: "", franchise: "", releaseDate: "", ageRating: "", trailerUrl: "", coverUrl: "", artUrl: "", genres: [] }}
        />
      </Card>
      <p className="mt-4 text-sm text-muted">Depois de criar o jogo, você adiciona as plataformas e os preços.</p>
    </>
  );
}
