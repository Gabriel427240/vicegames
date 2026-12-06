"use server";

import { z } from "zod";
import { publicQuote, quoteCart } from "./quote";
import { cartItemsSchema, type Quote } from "./types";

const couponSchema = z.string().max(60).nullish();

/** Orçamento do carrinho para a tela (preços, estoque e cupom conferidos no servidor). */
export async function getQuote(input: unknown, couponCode?: unknown): Promise<Quote | null> {
  const parsed = cartItemsSchema.safeParse(input);
  const coupon = couponSchema.safeParse(couponCode);
  if (!parsed.success || !coupon.success) return null;
  try {
    const q = await quoteCart(parsed.data, { couponCode: coupon.data });
    return q && publicQuote(q);
  } catch (err) {
    console.error("[carrinho] orçamento:", err);
    return null;
  }
}
