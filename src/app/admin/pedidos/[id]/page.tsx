import { sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { withDb } from "@/db";
import { ActionButton } from "@/features/admin/components/action-button";
import {
  adminCancelOrder,
  adminDeliverOrder,
  adminResendEmail,
} from "@/features/admin/order-actions";
import { AdminTitle, Card, Table } from "@/features/admin/ui";
import {
  formatDateTime,
  orderCode,
  OrderStatusBadge,
} from "@/features/orders/components/order-status";
import type { OrderStatus } from "@/features/orders/queries";
import { formatBRL } from "@/lib/utils/money";

export const dynamic = "force-dynamic";

const KEY_STATUS: Record<string, string> = {
  available: "disponível",
  reserved: "reservada",
  sold: "entregue",
  revoked: "revogada",
};
const PAY_STATUS: Record<string, string> = {
  pending: "pendente",
  approved: "aprovado",
  rejected: "recusado",
  cancelled: "cancelado",
  refunded: "reembolsado",
  charged_back: "contestado",
};

type Params = Promise<{ id: string }>;

export default async function AdminPedido({ params }: { params: Params }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const data = await withDb(async (db) => {
    const [o] = (await db.execute(sql`
      select o.*, to_json(o.created_at) #>> '{}' as created, to_json(o.paid_at) #>> '{}' as paid,
             u.email, pr.full_name, pr.cpf, (select c.code from coupons c where c.id = o.coupon_id) as coupon_code
      from orders o join auth.users u on u.id = o.user_id left join profiles pr on pr.id = o.user_id
      where o.id = ${id}`)) as unknown as {
      id: string;
      status: OrderStatus;
      payment_method: string;
      subtotal_cents: number;
      discount_cents: number;
      total_cents: number;
      created: string;
      paid: string | null;
      email: string;
      full_name: string | null;
      cpf: string | null;
      coupon_code: string | null;
    }[];
    if (!o) return null;
    const items = (await db.execute(sql`
      select oi.id, g.title, pl.name as platform, p.preorder, oi.unit_price_cents,
             oi.key_id is not null as has_key, to_json(oi.delivered_at) #>> '{}' as delivered, k.status as key_status
      from order_items oi join products p on p.id = oi.product_id join games g on g.id = p.game_id
      join platforms pl on pl.id = p.platform_id left join key_inventory k on k.id = oi.key_id
      where oi.order_id = ${id} order by g.title, oi.id`)) as unknown as {
      id: string;
      title: string;
      platform: string;
      preorder: boolean;
      unit_price_cents: number;
      has_key: boolean;
      delivered: string | null;
      key_status: string | null;
    }[];
    const payments = (await db.execute(sql`
      select gateway, gateway_payment_id, status, amount_cents, to_json(received_at) #>> '{}' as received
      from payments where order_id = ${id} order by received_at`)) as unknown as {
      gateway: string;
      gateway_payment_id: string;
      status: string;
      amount_cents: number;
      received: string;
    }[];
    const logs = (await db.execute(sql`
      select action, to_json(created_at) #>> '{}' as at, ip from audit_logs
      where entity = 'order' and entity_id = ${id} order by created_at desc limit 20`)) as unknown as {
      action: string;
      at: string;
      ip: string | null;
    }[];
    return { o, items, payments, logs };
  });
  if (!data) notFound();
  const { o, items, payments, logs } = data;
  const undelivered = items.filter((i) => !i.delivered).length;
  const cancel = adminCancelOrder.bind(null, o.id);
  const deliver = adminDeliverOrder.bind(null, o.id);
  const resend = adminResendEmail.bind(null, o.id);

  return (
    <>
      <Link href="/admin/pedidos" className="text-sm text-muted hover:text-foreground">
        ← Pedidos
      </Link>
      <AdminTitle title={`Pedido #${orderCode(o.id)}`}>
        <OrderStatusBadge status={o.status} />
      </AdminTitle>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <h2 className="mb-2 font-semibold">Cliente</h2>
          <p>{o.full_name ?? "—"}</p>
          <p className="text-sm text-muted">{o.email}</p>
          <p className="text-sm text-muted">
            CPF: {o.cpf ? `${o.cpf.slice(0, 3)}.***.***-${o.cpf.slice(9)}` : "—"}
          </p>
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold">Valores</h2>
          <p className="text-sm text-muted">Subtotal: {formatBRL(Number(o.subtotal_cents))}</p>
          <p className="text-sm text-muted">
            Desconto: {formatBRL(Number(o.discount_cents))}
            {o.coupon_code && (
              <>
                {" "}
                (cupom <span className="font-mono text-foreground">{o.coupon_code}</span>
                {o.payment_method === "pix" ? " + Pix" : ""})
              </>
            )}
          </p>
          <p className="font-semibold">
            Total ({o.payment_method.toUpperCase()}): {formatBRL(Number(o.total_cents))}
          </p>
          <p className="text-sm text-muted">Criado: {formatDateTime(o.created)}</p>
          {o.paid && <p className="text-sm text-muted">Pago: {formatDateTime(o.paid)}</p>}
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="font-semibold">Ações</h2>
          {o.status === "pending" && (
            <ActionButton
              action={cancel}
              label="Cancelar pedido"
              confirm="Cancelar este pedido e liberar as chaves?"
            />
          )}
          {o.status === "paid" && undelivered > 0 && (
            <ActionButton
              action={deliver}
              label={`Entregar ${undelivered} item(ns) pendente(s)`}
              variant="primary"
            />
          )}
          {(o.status === "paid" || o.status === "delivered") && (
            <ActionButton action={resend} label="Reenviar e-mail ao cliente" />
          )}
          {o.status === "cancelled" && (
            <p className="text-sm text-muted">Sem ações para pedido cancelado.</p>
          )}
        </Card>
      </div>

      <h2 className="mt-6 mb-3 font-display-heavy text-2xl">Itens</h2>
      <Table>
        <thead>
          <tr>
            <th>Produto</th>
            <th>Preço</th>
            <th>Chave</th>
            <th>Entregue</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id}>
              <td>
                {i.title} <span className="text-muted">• {i.platform}</span>
                {i.preorder && <span className="ml-2 text-xs text-info">pré-venda</span>}
              </td>
              <td className="tabular-nums">{formatBRL(Number(i.unit_price_cents))}</td>
              <td className="text-muted">
                {i.has_key ? (KEY_STATUS[i.key_status ?? ""] ?? i.key_status) : "sem chave"}
              </td>
              <td className="text-muted">{i.delivered ? formatDateTime(i.delivered) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </Table>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 font-display-heavy text-2xl">Pagamentos</h2>
          <Table>
            <thead>
              <tr>
                <th>Gateway</th>
                <th>ID</th>
                <th>Status</th>
                <th>Valor</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.gateway_payment_id}>
                  <td>{p.gateway}</td>
                  <td className="max-w-40 truncate font-mono text-xs">{p.gateway_payment_id}</td>
                  <td>{PAY_STATUS[p.status] ?? p.status}</td>
                  <td className="tabular-nums">{formatBRL(Number(p.amount_cents))}</td>
                </tr>
              ))}
              {!payments.length && (
                <tr>
                  <td colSpan={4} className="text-center text-muted">
                    Nenhum pagamento.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </section>
        <section>
          <h2 className="mb-3 font-display-heavy text-2xl">Histórico</h2>
          <Card className="p-0">
            <ul className="divide-y divide-border/60 text-sm">
              {logs.map((l, i) => (
                <li key={i} className="flex justify-between gap-3 px-4 py-2">
                  <span>{l.action}</span>
                  <span className="text-muted">{formatDateTime(l.at)}</span>
                </li>
              ))}
              {!logs.length && <li className="px-4 py-2 text-muted">Sem registros.</li>}
            </ul>
          </Card>
        </section>
      </div>
    </>
  );
}
