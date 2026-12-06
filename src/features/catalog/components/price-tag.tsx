import { formatBRL } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";
import { priceDisplay } from "../pricing";

type Props = {
  priceCents: number;
  oldPriceCents: number | null;
  size?: "sm" | "lg";
  className?: string;
};

/** Preço com destaque no Pix (amarelo), preço "de" riscado e parcelamento. */
export function PriceTag({ priceCents, oldPriceCents, size = "sm", className }: Props) {
  const p = priceDisplay(priceCents, oldPriceCents);
  const lg = size === "lg";

  return (
    <div className={cn("flex flex-col", lg ? "gap-1" : "gap-0.5", className)}>
      {p.oldCents && (
        <p className={cn("text-subtle", lg ? "text-sm" : "text-xs")}>
          <span className="sr-only">De </span>
          <s>{formatBRL(p.oldCents)}</s>
        </p>
      )}
      <p className="flex items-baseline gap-1.5">
        <span
          className={cn(
            "font-display font-extrabold text-brand tabular-nums",
            lg ? "text-4xl sm:text-5xl" : "text-2xl",
          )}
        >
          {formatBRL(p.pixCents)}
        </span>
        <span className={cn("font-semibold text-brand", lg ? "text-base" : "text-xs")}>no Pix</span>
      </p>
      <p className={cn("text-muted", lg ? "text-sm" : "text-xs")}>
        {p.installments.count > 1
          ? `ou ${formatBRL(p.cardCents)} em até ${p.installments.count}x de ${formatBRL(p.installments.valueCents)} sem juros`
          : `ou ${formatBRL(p.cardCents)} no cartão`}
      </p>
    </div>
  );
}

/** Selo de percentual de desconto. */
export function DiscountBadge({ percent, className }: { percent: number; className?: string }) {
  if (percent <= 0) return null;
  return (
    <span
      className={cn(
        "rounded-sm bg-brand px-1.5 py-0.5 font-display text-sm font-extrabold text-brand-foreground italic",
        className,
      )}
    >
      -{percent}%
    </span>
  );
}
