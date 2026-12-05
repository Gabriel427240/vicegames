import { BadgeCheck, Headset, Mail, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const platforms = [
  { slug: "playstation", name: "PlayStation" },
  { slug: "xbox", name: "Xbox" },
  { slug: "nintendo", name: "Nintendo Switch" },
  { slug: "pc", name: "PC" },
] as const;

const benefits = [
  { icon: Zap, title: "Pix ou cartão", text: "Pix com desconto e aprovação na hora" },
  { icon: Mail, title: "Entrega imediata", text: "Código no e-mail e na sua conta" },
  { icon: BadgeCheck, title: "Chaves oficiais", text: "Só de distribuidores autorizados" },
  { icon: Headset, title: "Suporte humano", text: "Ajuda de verdade para ativar" },
] as const;

/**
 * Home provisória da Fase 0. O hero 3D, as vitrines e as ofertas entram na Fase 1.
 */
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 sm:px-6">
      <section className="flex flex-1 flex-col items-center justify-center gap-8 py-12 text-center">
        <Image
          src="/logo/vice-games.png"
          alt="Vice Games"
          width={800}
          height={492}
          priority
          sizes="(min-width: 640px) 360px, 280px"
          className="h-auto w-[280px] sm:w-[360px]"
        />

        <h1 className="max-w-3xl font-display-heavy text-5xl text-balance sm:text-7xl">
          Seu próximo jogo, <span className="text-brand">no volume máximo</span>
        </h1>

        <p className="max-w-xl text-lg text-pretty text-muted">
          Chaves e códigos oficiais para PlayStation, Xbox, Nintendo Switch e PC, com entrega
          imediata. A loja está sendo montada.
        </p>

        <nav aria-label="Plataformas" className="flex flex-wrap justify-center gap-3">
          {platforms.map((platform) => (
            <Button key={platform.slug} variant="secondary" asChild>
              <Link href={`/plataforma/${platform.slug}`}>{platform.name}</Link>
            </Button>
          ))}
        </nav>
      </section>

      <section
        aria-label="Por que comprar na Vice Games"
        className="grid grid-cols-1 gap-3 pb-12 sm:grid-cols-2 lg:grid-cols-4"
      >
        {benefits.map(({ icon: Icon, title, text }) => (
          <div
            key={title}
            className="flex items-start gap-3 rounded-lg border border-border bg-surface p-4"
          >
            <Icon aria-hidden className="mt-0.5 size-6 shrink-0 text-brand" />
            <div className="text-left">
              <p className="font-display text-lg font-extrabold uppercase italic">{title}</p>
              <p className="text-sm text-muted">{text}</p>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
