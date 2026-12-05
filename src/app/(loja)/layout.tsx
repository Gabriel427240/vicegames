import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { BackToTop } from "@/components/motion/back-to-top";

export default function LojaLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-7xl px-4 outline-none sm:px-6">
        {children}
      </main>
      <SiteFooter />
      <BackToTop />
    </>
  );
}
