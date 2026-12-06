import type { Metadata } from "next";
import { CartView } from "@/features/cart/components/cart-view";

export const metadata: Metadata = {
  title: "Carrinho",
  robots: { index: false },
};

export default function CarrinhoPage() {
  return (
    <div className="flex flex-col gap-6 pt-6 pb-8">
      <h1 className="font-display-heavy text-4xl sm:text-5xl">Carrinho</h1>
      <CartView />
    </div>
  );
}
