import { ExternalLink, Gamepad2, KeyRound, LayoutDashboard, LogOut, Package, Tag, Users, Zap } from "lucide-react";
import Link from "next/link";
import { requireAdmin } from "@/features/admin/guard";

const NAV = [
  { href: "/admin", label: "Painel", icon: LayoutDashboard },
  { href: "/admin/pedidos", label: "Pedidos", icon: Package },
  { href: "/admin/jogos", label: "Jogos e preços", icon: Gamepad2 },
  { href: "/admin/chaves", label: "Chaves", icon: KeyRound },
  { href: "/admin/cupons", label: "Cupons", icon: Tag },
  { href: "/admin/ofertas", label: "Ofertas relâmpago", icon: Zap },
  { href: "/admin/equipe", label: "Equipe", icon: Users },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <aside className="border-b border-border bg-surface md:sticky md:top-0 md:h-dvh md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-2 p-4">
          <Link href="/admin" className="font-display-heavy text-xl">
            VICE <span className="text-brand">ADMIN</span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1 text-xs text-muted hover:text-foreground"
          >
            Loja <ExternalLink className="size-3" aria-hidden="true" />
          </Link>
        </div>
        <nav aria-label="Admin" className="overflow-x-auto px-2 pb-2 md:pb-4">
          <ul className="flex gap-1 md:flex-col">
            {NAV.map(({ href, label, icon: Icon }) => (
              <li key={href} className="shrink-0">
                <Link
                  href={href}
                  className="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm text-muted hover:bg-surface-raised hover:text-foreground"
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden px-4 md:block">
          <p className="truncate text-xs text-subtle">{user.email}</p>
          <form action="/auth/sair?next=/admin/entrar" method="post">
            <button
              type="submit"
              className="mt-1 flex min-h-9 items-center gap-2 text-xs text-muted hover:text-foreground"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              Sair do painel
            </button>
          </form>
        </div>
      </aside>
      <main id="conteudo" className="min-w-0 p-4 sm:p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}
