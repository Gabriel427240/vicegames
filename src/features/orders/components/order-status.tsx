import { cn } from "@/lib/utils/cn";
import type { OrderStatus } from "../queries";

const META: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: "Aguardando pagamento", className: "bg-brand/15 text-brand" },
  paid: { label: "Pago", className: "bg-info/15 text-info" },
  delivered: { label: "Entregue", className: "bg-success/15 text-success" },
  cancelled: { label: "Cancelado", className: "bg-white/10 text-muted" },
  refunded: { label: "Reembolsado", className: "bg-white/10 text-muted" },
};

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const m = META[status];
  return (
    <span className={cn("inline-flex rounded-full px-3 py-1 text-sm font-semibold", m.className, className)}>
      {m.label}
    </span>
  );
}

export const orderCode = (id: string) => id.slice(0, 8).toUpperCase();

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}
