import { sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { withDb } from "@/db";
import { ActionButton } from "@/features/admin/components/action-button";
import { CouponForm } from "@/features/admin/components/coupon-form";
import { deleteCoupon, toggleCoupon } from "@/features/admin/coupon-actions";
import { couponStatus, TONE_CLASS } from "@/features/admin/coupon-status";
import { AdminTitle, Card, Stat, Table } from "@/features/admin/ui";
import { toBrasiliaInput, formatBrasilia } from "@/lib/utils/datetime";
import { centsToInput, formatBRL } from "@/lib/utils/money";
import type { CouponListRow } from "../page";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

const STATUS: Record<string, string> = {
  pending: "Aguardando pagamento",
  paid: "Pago",
  delivered: "Entregue",
  cancelled: "Cancelado",
  refunded: "Estornado",
};

export default async function EditarCupom({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { id } = await params;
  const q = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const data = await withDb(async (db) => {
    const [coupon] = (await db.execute(sql`
      select c.*,
        (select count(*)::int from orders o where o.coupon_id = c.id and o.status in ('paid', 'delivered')) as paid_orders,
        (select coalesce(sum(o.discount_cents), 0)::int from orders o where o.coupon_id = c.id and o.status in ('paid', 'delivered')) as discount_given
      from coupons c where c.id = ${id}`)) as unknown as CouponListRow[];
    if (!coupon) return null;
    const orders = (await db.execute(sql`
      select o.id, o.status, o.total_cents, o.discount_cents, o.created_at, u.email
      from orders o join auth.users u on u.id = o.user_id
      where o.coupon_id = ${id} order by o.created_at desc limit 20`)) as unknown as {
      id: string;
      status: string;
      total_cents: number;
      discount_cents: number;
      created_at: Date;
      email: string | null;
    }[];
    return { coupon, orders };
  });
  if (!data) notFound();
  const { coupon: c, orders } = data;
  const st = couponStatus(c);

  return (
    <>
      <Link href="/admin/cupons" className="text-sm text-muted hover:text-foreground">
        ← Cupons
      </Link>
      <AdminTitle title={c.code}>
        <span className={`rounded px-2 py-1 text-sm font-semibold ${TONE_CLASS[st.tone]}`}>{st.label}</span>
      </AdminTitle>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Usos (inclui pendentes)" value={`${c.used_count}${c.usage_limit !== null ? ` / ${c.usage_limit}` : ""}`} />
        <Stat label="Pedidos pagos" value={String(c.paid_orders)} />
        <Stat label="Descontos concedidos" value={formatBRL(Number(c.discount_given))} hint="Cupom + Pix nos pedidos pagos" />
      </div>

      <Card className="mb-6">
        <CouponForm
          key={c.id}
          notice={q.criado ? "Cupom criado." : undefined}
          coupon={{
            id: c.id,
            code: c.code,
            type: c.type,
            value: c.type === "percent" ? (Number(c.value) / 100).toLocaleString("pt-BR") : centsToInput(Number(c.value)),
            minSubtotal: Number(c.min_subtotal_cents) > 0 ? centsToInput(Number(c.min_subtotal_cents)) : "",
            validFrom: toBrasiliaInput(c.valid_from),
            validUntil: toBrasiliaInput(c.valid_until),
            usageLimit: c.usage_limit === null ? "" : String(c.usage_limit),
            active: c.active,
          }}
        />
      </Card>

      <div className="mb-8 flex flex-wrap gap-3">
        <ActionButton
          action={toggleCoupon.bind(null, c.id, !c.active)}
          label={c.active ? "Desativar cupom" : "Ativar cupom"}
        />
        {orders.length === 0 && (
          <ActionButton
            action={deleteCoupon.bind(null, c.id)}
            label="Apagar cupom"
            confirm={`Apagar o cupom ${c.code}? Isso não pode ser desfeito.`}
          />
        )}
      </div>

      <h2 className="mb-3 font-display-heavy text-2xl">Pedidos com este cupom</h2>
      {orders.length === 0 ? (
        <p className="text-sm text-muted">Nenhum pedido ainda.</p>
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Cliente</th>
              <th>Situação</th>
              <th>Data</th>
              <th className="text-right">Desconto</th>
              <th className="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>
                  <Link href={`/admin/pedidos/${o.id}`} className="font-mono hover:text-brand">
                    #{o.id.slice(0, 8).toUpperCase()}
                  </Link>
                </td>
                <td className="text-muted">{o.email ?? "—"}</td>
                <td>{STATUS[o.status] ?? o.status}</td>
                <td className="text-muted">{formatBrasilia(o.created_at)}</td>
                <td className="text-right tabular-nums">− {formatBRL(Number(o.discount_cents))}</td>
                <td className="text-right tabular-nums">{formatBRL(Number(o.total_cents))}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}
