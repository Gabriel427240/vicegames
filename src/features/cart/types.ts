import { z } from "zod";

/** Máximo de unidades de um mesmo produto por pedido (evita revenda em massa). */
export const MAX_QTY = 5;
/** Máximo de produtos diferentes no carrinho. */
export const MAX_LINES = 20;

export const cartItemSchema = z.object({
  productId: z.uuid(),
  quantity: z.number().int().min(1).max(MAX_QTY),
});

export const cartItemsSchema = z.array(cartItemSchema).max(MAX_LINES);

export type CartItem = z.infer<typeof cartItemSchema>;

export type QuoteIssue = "indisponivel" | "sem-estoque" | "estoque-parcial";

export type QuoteLine = {
  productId: string;
  gameSlug: string;
  title: string;
  coverUrl: string | null;
  platformSlug: string;
  platformName: string;
  platformFamily: "playstation" | "xbox" | "nintendo" | "pc";
  edition: string | null;
  type: "key" | "gift_card" | "subscription";
  preorder: boolean;
  /** Preço unitário efetivo (cartão), com oferta relâmpago aplicada. */
  unitPriceCents: number;
  oldPriceCents: number | null;
  /** Quantidade pedida, já limitada ao estoque disponível. */
  quantity: number;
  /** Quantidade que o cliente tinha no carrinho. */
  requested: number;
  issue: QuoteIssue | null;
};

export type Quote = {
  lines: QuoteLine[];
  /** Produtos do carrinho que não existem mais ou foram desativados. */
  removed: string[];
  /** Soma dos itens (preço cheio, sem descontos). */
  subtotalCents: number;
  /** Cupom aplicado (validado no servidor). */
  coupon: { code: string; discountCents: number } | null;
  /** Motivo de o cupom digitado não valer (o pedido não fecha enquanto houver). */
  couponError: string | null;
  /** Total no cartão: subtotal menos o cupom. */
  totalCents: number;
  /** Total no Pix: o desconto do Pix incide sobre o total com cupom. */
  pixTotalCents: number;
  installments: { count: number; valueCents: number };
  /** Há algo que impede fechar o pedido como está. */
  blocked: boolean;
};
