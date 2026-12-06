"use client";

import { useEffect } from "react";
import { useCart } from "../store";

/** Lê o carrinho do localStorage depois da hidratação e sincroniza entre abas. */
export function CartHydrator() {
  useEffect(() => {
    void useCart.persist.rehydrate();
    const onStorage = (e: StorageEvent) => {
      if (e.key === "vice-carrinho") void useCart.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return null;
}
