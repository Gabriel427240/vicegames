import { BadgeCheck, Lock, RotateCcw, ShieldCheck, Trophy } from "lucide-react";
import Link from "next/link";
import { CountUp } from "@/components/motion/count-up";
import { FAMILY_META, FAMILY_ORDER } from "@/features/catalog/platform-meta";
import { PaymentBrands } from "./payment-brands";

/**
 * Número exibido no rodapé. Precisa ser verdadeiro (CDC: publicidade enganosa).
 * Atualizar à mão; na Fase 3 pode vir da contagem de pedidos pagos.
 */
const JOGOS_VENDIDOS = 1000;

const guarantees = [
  {
    icon: RotateCcw,
    title: "7 dias de garantia",
    text: "Problema com o código? Resolvemos ou devolvemos.",
  },
  {
    icon: ShieldCheck,
    title: "Compra 100% segura",
    text: "Pagamento processado pelo Mercado Pago.",
  },
  {
    icon: BadgeCheck,
    title: "Chaves oficiais",
    text: "Só de distribuidores autorizados.",
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-surface">
      {/* Números e garantias */}
      <div className="border-b border-border bg-[radial-gradient(60%_120%_at_0%_0%,rgb(252_196_0/0.08),transparent_60%)]">
        <ul className="mx-auto grid max-w-7xl gap-4 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <li className="flex items-center gap-4 rounded-2xl border border-brand/30 bg-brand/5 p-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand text-brand-foreground">
              <Trophy className="size-6" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display-heavy text-4xl text-brand not-italic">
                <CountUp to={JOGOS_VENDIDOS} prefix="+" />
              </p>
              <p className="text-sm text-muted">jogos vendidos</p>
            </div>
          </li>
          {guarantees.map(({ icon: Icon, title, text }) => (
            <li
              key={title}
              className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-lg font-extrabold uppercase">{title}</p>
                <p className="text-sm text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div className="flex flex-col gap-2">
          <p className="font-display-heavy text-2xl">
            Vice <span className="text-brand">Games</span>
          </p>
          <p className="max-w-xs text-sm text-muted">
            Chaves e códigos oficiais, de distribuidores autorizados. Pague no Pix ou no cartão e
            receba na hora.
          </p>
        </div>
        <nav aria-label="Plataformas" className="flex flex-col gap-2 text-sm">
          <p className="font-semibold">Plataformas</p>
          {FAMILY_ORDER.map((f) => (
            <Link key={f} href={`/plataforma/${f}`} className="text-muted hover:text-foreground">
              {FAMILY_META[f].label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Loja" className="flex flex-col gap-2 text-sm">
          <p className="font-semibold">Loja</p>
          <Link href="/jogos" className="text-muted hover:text-foreground">
            Todos os jogos
          </Link>
          <Link href="/promocoes" className="text-muted hover:text-foreground">
            Promoções
          </Link>
          <Link href="/pre-venda" className="text-muted hover:text-foreground">
            Pré-venda
          </Link>
        </nav>
      </div>

      {/* Pagamento e segurança */}
      <div className="mx-auto flex max-w-7xl flex-col gap-6 border-t border-border px-4 py-6 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold tracking-wider text-muted uppercase">
            Formas de pagamento
          </p>
          <PaymentBrands />
          <p className="text-xs text-subtle">Cartão em até 6x sem juros • Pix com desconto</p>
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold tracking-wider text-muted uppercase">Segurança</p>
          <ul className="flex flex-wrap gap-2">
            <SecuritySeal icon={Lock} title="Site seguro" text="Conexão HTTPS" />
            <SecuritySeal icon={ShieldCheck} title="Compra protegida" text="Mercado Pago" />
            <SecuritySeal icon={RotateCcw} title="Garantia" text="7 dias" />
          </ul>
        </div>
      </div>

      <p className="border-t border-border px-4 py-4 text-center text-xs text-subtle">
        © {new Date().getFullYear()} Vice Games. Marcas e jogos citados pertencem aos seus
        respectivos donos.
      </p>
    </footer>
  );
}

function SecuritySeal({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof Lock;
  title: string;
  text: string;
}) {
  return (
    <li className="flex items-center gap-2 rounded-lg border border-success/40 bg-success/10 px-3 py-1.5">
      <Icon className="size-5 text-success" aria-hidden="true" />
      <span className="flex flex-col leading-tight">
        <span className="text-xs font-bold uppercase">{title}</span>
        <span className="text-[11px] text-muted">{text}</span>
      </span>
    </li>
  );
}
