import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <p className="font-display-heavy text-7xl text-brand">404</p>
      <h1 className="font-display-heavy text-3xl">Fase não encontrada</h1>
      <p className="max-w-sm text-muted">
        Essa página não existe ou o jogo saiu do catálogo. Que tal procurar outro?
      </p>
      <div className="flex gap-3">
        <Button asChild>
          <Link href="/jogos">Ver jogos</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/">Início</Link>
        </Button>
      </div>
    </div>
  );
}
