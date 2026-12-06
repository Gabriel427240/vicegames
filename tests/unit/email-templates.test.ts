import { describe, expect, it } from "vitest";
import { orderPaidEmail } from "@/lib/email/templates";

const base = {
  orderId: "b16b07ba-c5ca-4bce-9b06-f8184cb9a97e",
  customerName: "Cliente Teste",
  totalCents: 9490,
  method: "pix" as const,
  orderUrl: "https://www.vicegamestc.com/pedido/b16b07ba-c5ca-4bce-9b06-f8184cb9a97e",
};

describe("orderPaidEmail", () => {
  it("avisa chave pronta sem incluir código e com link do pedido", () => {
    const e = orderPaidEmail({
      ...base,
      items: [{ title: "Cyberpunk 2077", platform: "PlayStation 5", preorder: false, delivered: true }],
    });
    expect(e.subject).toBe("Sua chave chegou! Pedido #B16B07BA");
    expect(e.html).toContain("Ver minha chave");
    expect(e.html).toContain(base.orderUrl);
    expect(e.html).toContain("R$ 94,90");
    expect(e.text).toContain("chave pronta");
  });

  it("pré-venda: confirma pagamento e avisa o lançamento", () => {
    const e = orderPaidEmail({
      ...base,
      items: [{ title: "Jogo Futuro", platform: "PC", preorder: true, delivered: false }],
    });
    expect(e.subject).toBe("Pagamento confirmado — pedido #B16B07BA");
    expect(e.html).toContain("No lançamento");
  });

  it("escapa HTML vindo do banco", () => {
    const e = orderPaidEmail({
      ...base,
      customerName: "<script>x</script>",
      items: [{ title: '<img src=x onerror="alert(1)">', platform: "PC", preorder: false, delivered: true }],
    });
    expect(e.html).not.toContain("<img src=x");
    expect(e.html).not.toContain("<script>");
    expect(e.html).toContain("&lt;img");
  });
});
