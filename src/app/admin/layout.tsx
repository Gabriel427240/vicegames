import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin Vice Games" },
  robots: { index: false, follow: false },
};

/** Raiz do admin: o painel protegido fica em (painel)/ e a entrada própria em entrar/. */
export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return children;
}
