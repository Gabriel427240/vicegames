import { ExternalLink, Gamepad2, KeyRound, LayoutDashboard, Package, Tag, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/features/admin/guard";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin Vice Games" },
  robots: { index: false, follow: false },
};

const NAV = [
  { href: "/admin", label: "Painel", icon: LayoutDashboard },
  { href: "/admin/pedidos", label: "Pedidos", icon: Package },
  { href: "/admin/jogos", label: "Jogos e preços", icon: Gamepad2 },
  { href: "/admin/chaves", label: "Chaves", icon: KeyRound },
  { href: "/admin/cupons", label: "Cupons", icon: Tag },
  { href: "/admin/ofertas", label: "Ofertas relâmpago", icon: Zap },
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
        <p className="hidden truncate px-4 text-xs text-subtle md:block">{user.email}</p>
      </aside>
      <main id="conteudo" className="min-w-0 p-4 sm:p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}
