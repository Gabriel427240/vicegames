import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile, isProfileComplete } from "@/features/auth/profile";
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
  const profile = await getProfile(user.id);
  if (!isProfileComplete(profile)) redirect("/conta/dados?completar=1&next=/checkout");

  return (
    <div className="flex flex-col gap-6 pt-6 pb-8">
      <h1 className="font-display-heavy text-4xl sm:text-5xl">Finalizar compra</h1>
      <CheckoutForm
        email={user.email ?? ""}
        name={profile!.full_name!}
        cpf={profile!.cpf!}
        cardEnabled={canSimulate()}
      />
    </div>
  );
}
