import { sql } from "drizzle-orm";
import type { Metadata } from "next";
import { withDb } from "@/db";
import { requireUser } from "@/features/auth/session";
import { CheckoutForm } from "@/features/checkout/components/checkout-form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { canSimulate, paymentsEnabled } from "@/lib/payments";

export const metadata: Metadata = {
  title: "Finalizar compra",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  if (!paymentsEnabled()) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 py-16 text-center">
        <h1 className="font-display-heavy text-4xl">Pagamentos em breve</h1>
        <p className="text-muted">
          Estamos finalizando a integração com o Mercado Pago. Seu carrinho fica salvo neste
          aparelho.
        </p>
        <Button asChild>
          <Link href="/carrinho">Voltar ao carrinho</Link>
        </Button>
      </div>
    );
  }
  const rows = await withDb((db) =>
    db.execute(sql`select full_name, cpf from profiles where id = ${user.id}`),
  );
  const profile = (
    rows as unknown as { full_name: string | null; cpf: string | null }[] | null
  )?.[0];

  return (
    <div className="flex flex-col gap-6 pt-6 pb-8">
      <h1 className="font-display-heavy text-4xl sm:text-5xl">Finalizar compra</h1>
      <CheckoutForm
        email={user.email ?? ""}
        defaultName={profile?.full_name ?? String(user.user_metadata?.full_name ?? "")}
        defaultCpf={profile?.cpf ?? ""}
        cardEnabled={canSimulate()}
      />
    </div>
  );
}
