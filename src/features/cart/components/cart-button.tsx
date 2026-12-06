"use client";

import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";
import { selectCount, useCart } from "../store";

/** Ícone do carrinho no cabeçalho, com a quantidade de itens. */
export function CartButton({ className }: { className?: string }) {
  const count = useCart(selectCount);
  const hydrated = useCart((s) => s.hydrated);
  const shown = hydrated ? count : 0;
  return (
    <Link
      href="/carrinho"
      aria-label={shown ? `Carrinho, ${shown} ${shown === 1 ? "item" : "itens"}` : "Carrinho"}
      className={cn(
        "relative grid size-11 place-items-center rounded-full border border-white/15 transition-colors hover:border-white/40",
        className,
      )}
    >
      <ShoppingCart className="size-5" aria-hidden="true" />
      {shown > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-brand px-1 text-xs font-bold text-brand-foreground tabular-nums"
        >
          {shown > 9 ? "9+" : shown}
        </span>
      )}
    </Link>
  );
}
