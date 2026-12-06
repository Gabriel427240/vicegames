"use server";

import { quoteCart } from "./quote";
import { cartItemsSchema, type Quote } from "./types";

/** Orçamento do carrinho para a tela (preços e estoque atuais do servidor). */
export async function getQuote(input: unknown): Promise<Quote | null> {
  const parsed = cartItemsSchema.safeParse(input);
  if (!parsed.success) return null;
  try {
    return await quoteCart(parsed.data);
  } catch (err) {
    console.error("[carrinho] orçamento:", err);
    return null;
  }
}
