import { formatBRL } from "@/lib/utils/money";

/** Escapa texto vindo do banco antes de pôr no HTML do e-mail. */
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Moldura das mensagens: tabela e estilos inline (compatível com Gmail e Outlook). */
function layout(content: string, preheader: string) {
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vice Games</title></head>
<body style="margin:0;padding:0;background:#0c0818">
<span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0c0818;padding:32px 12px;font-family:Arial,Helvetica,sans-serif">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#171230;border:1px solid #34295e;border-radius:16px">
<tr><td style="padding:28px 28px 0;font-size:22px;font-weight:900;font-style:italic;color:#ffffff">VICE <span style="color:#FCC400">GAMES</span></td></tr>
<tr><td style="padding:16px 28px 28px;color:#ffffff">${content}</td></tr>
</table>
<p style="margin:16px 0 0;color:#8a80b0;font-size:12px">Vice Games • Chaves oficiais de distribuidores autorizados</p>
</td></tr></table></body></html>`;
}

function button(href: string, label: string) {
  return `<a href="${esc(href)}" style="display:inline-block;background:#FCC400;color:#000000;font-weight:800;text-decoration:none;padding:14px 28px;border-radius:8px;font-size:16px">${esc(label)}</a>`;
}

export type OrderEmailData = {
  orderId: string;
  customerName: string | null;
  totalCents: number;
  method: "pix" | "card";
  items: { title: string; platform: string; preorder: boolean; delivered: boolean }[];
  orderUrl: string;
};

/** Pagamento aprovado: aviso de chave pronta (o código fica só na página do pedido). */
export function orderPaidEmail(d: OrderEmailData) {
  const code = d.orderId.slice(0, 8).toUpperCase();
  const ready = d.items.filter((i) => i.delivered);
  const launch = d.items.filter((i) => !i.delivered && i.preorder);
  const first = d.customerName?.split(/\s+/)[0];
  const rows = d.items
    .map(
      (i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #34295e;color:#ffffff;font-size:14px">${esc(i.title)}<br><span style="color:#b6aed6">${esc(i.platform)}${i.preorder ? " • Pré-venda" : ""}</span></td>
<td align="right" style="padding:8px 0;border-bottom:1px solid #34295e;font-size:13px;color:${i.delivered ? "#22c55e" : "#38bdf8"}">${i.delivered ? "Chave pronta" : "No lançamento"}</td></tr>`,
    )
    .join("");

  const subject = ready.length
    ? `Sua chave chegou! Pedido #${code}`
    : `Pagamento confirmado — pedido #${code}`;
  const intro = ready.length
    ? `${ready.length === 1 ? "Sua chave já está disponível" : `Suas ${ready.length} chaves já estão disponíveis`} na página do pedido.`
    : "Recebemos seu pagamento.";

  const html = layout(
    `<h1 style="margin:0 0 8px;font-size:24px">${first ? `${esc(first)}, pagamento` : "Pagamento"} confirmado!</h1>
<p style="margin:0 0 20px;color:#b6aed6;font-size:16px;line-height:1.5">${intro}${launch.length ? " Os itens de pré-venda chegam no dia do lançamento, e avisamos por e-mail." : ""}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px">${rows}</table>
<p style="margin:0 0 24px;font-size:15px;color:#ffffff">Total pago (${d.method === "pix" ? "Pix" : "cartão"}): <strong style="color:#FCC400">${formatBRL(d.totalCents)}</strong></p>
${button(d.orderUrl, ready.length > 1 ? "Ver minhas chaves" : ready.length ? "Ver minha chave" : "Ver pedido")}
<p style="margin:24px 0 0;color:#8a80b0;font-size:13px;line-height:1.5">Por segurança, o código não vai neste e-mail: ele aparece só para você, logado na sua conta. Garantia de 7 dias para qualquer problema com o código.</p>`,
    intro,
  );

  const text = [
    `Pagamento confirmado — pedido #${code}`,
    "",
    intro,
    "",
    ...d.items.map((i) => `- ${i.title} (${i.platform}): ${i.delivered ? "chave pronta" : "no lançamento"}`),
    "",
    `Total pago: ${formatBRL(d.totalCents)}`,
    `Ver pedido: ${d.orderUrl}`,
  ].join("\n");

  return { subject, html, text };
}
