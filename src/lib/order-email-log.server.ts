import { EmailAPIError } from "@lovable.dev/email-js";

type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
export type EmailLogEntry = { id: string; token: string };

const OPEN_STATES = ["enviando", "erro", "bloqueado"];

export const emailOpenPixelUrl = (origin: string, token: string) => `${origin}/api/public/email/open/${token}`;
export const emailClickUrl = (origin: string, token: string) => `${origin}/api/public/email/click/${token}`;

/** One history row per paid order (retries reuse it); each admin test gets its own row. Never blocks sending. */
export async function openEmailLog(admin: AdminClient, input: { orderId: string | null; templateId: string; recipient: string; isTest: boolean }): Promise<EmailLogEntry | null> {
  try {
    if (input.orderId) {
      await admin.from("order_email_sends").upsert(
        { order_id: input.orderId, template_id: input.templateId, recipient: input.recipient, is_test: false },
        { onConflict: "order_id", ignoreDuplicates: true },
      );
      const { data } = await admin.from("order_email_sends").select("id,open_token").eq("order_id", input.orderId).maybeSingle();
      return data ? { id: data.id, token: data.open_token } : null;
    }
    const { data } = await admin.from("order_email_sends")
      .insert({ template_id: input.templateId, recipient: input.recipient, is_test: input.isTest })
      .select("id,open_token").single();
    return data ? { id: data.id, token: data.open_token } : null;
  } catch {
    return null;
  }
}

export function emailFailureText(error: unknown) {
  if (error instanceof EmailAPIError) {
    if (error.status === 429) return "Limite de envios atingido no momento; o envio é tentado de novo.";
    if (error.code === "domain_not_verified") return "Domínio de envio ainda não verificado.";
    if (error.code === "emails_disabled") return "Envio de e-mails desligado.";
  }
  const message = error instanceof Error ? error.message : "";
  return `Falha no envio${message ? `: ${message.slice(0, 160)}` : "."}`;
}

export async function finishEmailLog(admin: AdminClient, entry: EmailLogEntry | null, outcome: { sent: boolean } | { error: unknown }) {
  if (!entry) return;
  try {
    const patch = "error" in outcome
      ? { status: "erro", error: emailFailureText(outcome.error) }
      : outcome.sent
        ? { status: "enviado", error: null, sent_at: new Date().toISOString() }
        : { status: "bloqueado", error: "Endereço bloqueado para e-mails (voltou antes, marcou spam ou pediu para sair)." };
    // A bounce/complaint recorded later must not be overwritten by a retry of the same send.
    await admin.from("order_email_sends").update(patch).eq("id", entry.id).in("status", OPEN_STATES);
  } catch { /* History is informative only; sending already finished. */ }
}
