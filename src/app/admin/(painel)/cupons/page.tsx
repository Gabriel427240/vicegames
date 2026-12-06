import { sql } from "drizzle-orm";
import { Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { withDb } from "@/db";
import { couponLabel } from "@/features/cart/coupon";
import { couponStatus, TONE_CLASS } from "@/features/admin/coupon-status";
import { AdminTitle, Table } from "@/features/admin/ui";
import { formatBrasilia } from "@/lib/utils/datetime";
import { formatBRL } from "@/lib/utils/money";

export const metadata = { title: "Cupons" };
export const dynamic = "force-dynamic";

export type CouponListRow = {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  min_subtotal_cents: number;
  valid_from: Date | null;
  valid_until: Date | null;
  usage_limit: number | null;
  used_count: number;
  active: boolean;
  paid_orders: number;
  discount_given: number;
};

export default async function AdminCupons() {
  const coupons = ((await withDb((db) =>
    db.execute(sql`
      select c.*,
        (select count(*)::int from orders o where o.coupon_id = c.id and o.status in ('paid', 'delivered')) as paid_orders,
        (select coalesce(sum(o.discount_cents), 0)::int from orders o where o.coupon_id = c.id and o.status in ('paid', 'delivered')) as discount_given
      from coupons c order by c.active desc, c.created_at desc limit 300`),
  )) ?? []) as unknown as CouponListRow[];

  return (
    <>
      <AdminTitle title="Cupons">
        <Button asChild>
          <Link href="/admin/cupons/novo">
            <Plus aria-hidden="true" />
            Novo cupom
          </Link>
        </Button>
      </AdminTitle>
      <p className="mb-4 text-sm text-muted">
        O desconto do cupom vale para o pedido inteiro e o Pix ainda dá os 5% em cima. O uso é contado ao gerar o pedido e
        devolvido se ele for cancelado ou vencer.
      </p>
      {coupons.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-6 text-center text-muted">Nenhum cupom ainda.</p>
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Desconto</th>
              <th>Situação</th>
              <th>Validade</th>
              <th className="text-right">Usos</th>
              <th className="text-right">Pedidos pagos</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => {
              const st = couponStatus(c);
              return (
                <tr key={c.id}>
                  <td>
                    <Link href={`/admin/cupons/${c.id}`} className="font-mono font-semibold hover:text-brand">
                      {c.code}
                    </Link>
                  </td>
                  <td>
                    {couponLabel(c.type, Number(c.value))}
                    {Number(c.min_subtotal_cents) > 0 && (
                      <span className="block text-xs text-subtle">acima de {formatBRL(Number(c.min_subtotal_cents))}</span>
                    )}
                  </td>
                  <td>
                    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${TONE_CLASS[st.tone]}`}>{st.label}</span>
                  </td>
                  <td className="text-xs text-muted">
                    {c.valid_from || c.valid_until ? (
                      <>
                        {c.valid_from ? `de ${formatBrasilia(c.valid_from)}` : "já vale"}
                        <br />
                        {c.valid_until ? `até ${formatBrasilia(c.valid_until)}` : "sem prazo"}
                      </>
                    ) : (
                      "sem prazo"
                    )}
                  </td>
                  <td className="text-right tabular-nums">
                    {c.used_count}
                    {c.usage_limit !== null && <span className="text-subtle"> / {c.usage_limit}</span>}
                  </td>
                  <td className="text-right tabular-nums">
                    {c.paid_orders}
                    {c.paid_orders > 0 && (
                      <span className="block text-xs text-subtle">− {formatBRL(Number(c.discount_given))} em descontos</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}
