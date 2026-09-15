/**
 * Fila de e-mails do pós-compra (confirmação, preparação, envio com rastreio).
 * Roda somente no servidor.
 */
export type QueueRow = {
  id: string;
  to_email: string;
  subject: string;
  body: string;
};

async function sendOne(row: QueueRow): Promise<void> {
  const apiKey = process.env["RESEND_API_KEY"];
  const from = process.env["EMAIL_FROM"];
  if (!apiKey || !from) {
    throw new Error(
      "Envio de e-mail ainda não configurado: falta o domínio de e-mail verificado.",
    );
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [row.to_email],
      subject: row.subject,
      html: row.body.replace(/\n/g, "<br />"),
    }),
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error(`Falha ao enviar e-mail [${response.status}]: ${detail}`);
    throw new Error(`Provedor de e-mail respondeu ${response.status}: ${detail}`);
  }
}

export async function processEmailQueue(
  limit = 25,
): Promise<{ enviados: number; falhas: number; detalhes: string[] }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("email_queue")
    .select("id, to_email, subject, body")
    .eq("status", "pendente")
    .lte("send_at", new Date().toISOString())
    .order("send_at", { ascending: true })
    .limit(limit);
  if (error) throw error;

  const rows = (data ?? []) as QueueRow[];
  let enviados = 0;
  let falhas = 0;
  const detalhes: string[] = [];

  for (const row of rows) {
    try {
      await sendOne(row);
      await supabaseAdmin
        .from("email_queue")
        .update({ status: "enviado", sent_at: new Date().toISOString(), error: null })
        .eq("id", row.id);
      enviados += 1;
    } catch (err) {
      falhas += 1;
      const message = err instanceof Error ? err.message : String(err);
      detalhes.push(message);
      await supabaseAdmin.from("email_queue").update({ error: message }).eq("id", row.id);
    }
  }

  return { enviados, falhas, detalhes: [...new Set(detalhes)] };
}
