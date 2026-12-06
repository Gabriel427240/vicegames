"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { MAX_LINES, MAX_QTY, type CartItem } from "./types";

/**
 * Carrinho no navegador (localStorage). Guarda só id e quantidade:
 * preço, estoque e totais vêm sempre do servidor (quoteCart).
 */
type CartState = {
  items: CartItem[];
  /** Cupom digitado (o servidor valida e calcula o desconto a cada orçamento). */
  couponCode: string | null;
  /** true depois de ler o localStorage (evita divergência com o HTML do servidor). */
  hydrated: boolean;
  add: (productId: string, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  setCoupon: (code: string | null) => void;
  clear: () => void;
};

const clamp = (n: number) => Math.max(1, Math.min(MAX_QTY, Math.floor(n)));

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      couponCode: null,
      hydrated: false,
      add: (productId, quantity = 1) =>
        set((s) => {
          const found = s.items.find((i) => i.productId === productId);
          if (found) {
            return {
              items: s.items.map((i) =>
                i.productId === productId ? { ...i, quantity: clamp(i.quantity + quantity) } : i,
              ),
            };
          }
          if (s.items.length >= MAX_LINES) return s;
          return { items: [...s.items, { productId, quantity: clamp(quantity) }] };
        }),
      setQuantity: (productId, quantity) =>
        set((s) => ({
          items: s.items.map((i) =>
            i.productId === productId ? { ...i, quantity: clamp(quantity) } : i,
          ),
        })),
      remove: (productId) =>
        set((s) => ({ items: s.items.filter((i) => i.productId !== productId) })),
      setCoupon: (code) => set({ couponCode: code }),
      clear: () => set({ items: [], couponCode: null }),
    }),
    {
      name: "vice-carrinho",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ items: s.items, couponCode: s.couponCode }),
      skipHydration: true,
      onRehydrateStorage: () => () => useCart.setState({ hydrated: true }),
    },
  ),
);

/** Total de unidades (para o selo do cabeçalho). */
export const selectCount = (s: CartState) => s.items.reduce((n, i) => n + i.quantity, 0);
