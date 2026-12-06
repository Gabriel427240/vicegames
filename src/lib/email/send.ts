import "server-only";

/**
 * Envio de e-mail pela API do Resend (sem SDK).
 * Sem RESEND_API_KEY (dev/CI), só registra no log e segue: e-mail nunca derruba uma compra.
 */
export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Evita e-mail duplicado se a mesma rotina rodar duas vezes (24 h no Resend). */
  idempotencyKey?: string;
}): Promise<{ sent: boolean }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    console.info(`[email] não enviado (Resend não configurado): "${input.subject}" para ${input.to}`);
    return { sent: false };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...(input.idempotencyKey ? { "Idempotency-Key": input.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error(`[email] Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
      return { sent: false };
    }
    return { sent: true };
  } catch (err) {
    console.error("[email] falha ao enviar:", err);
    return { sent: false };
  }
}
