"use client";

import { Check, ShoppingCart, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "../store";

/** Botões de compra da página do jogo. */
export function AddToCart({ productId, available }: { productId: string; available: boolean }) {
  const add = useCart((s) => s.add);
  const router = useRouter();
  const [added, setAdded] = useState(false);

  if (!available) {
    return (
      <div className="flex flex-col gap-2">
        <Button size="lg" disabled className="w-full sm:w-auto">
          Esgotado
        </Button>
        <p className="text-xs text-subtle">Sem chaves no momento. Volte em breve.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          size="lg"
          className="w-full sm:w-auto"
          onClick={() => {
            add(productId);
            router.push("/carrinho");
          }}
        >
          <Zap aria-hidden="true" />
          Comprar agora
        </Button>
        <Button
          size="lg"
          variant="secondary"
          className="w-full sm:w-auto"
          onClick={() => {
            add(productId);
            setAdded(true);
          }}
        >
          {added ? <Check aria-hidden="true" /> : <ShoppingCart aria-hidden="true" />}
          {added ? "Adicionado" : "Adicionar ao carrinho"}
        </Button>
      </div>
      <p role="status" className="min-h-5 text-sm text-success">
        {added && (
          <>
            Item no carrinho.{" "}
            <Link href="/carrinho" className="font-semibold underline underline-offset-2">
              Ver carrinho
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
