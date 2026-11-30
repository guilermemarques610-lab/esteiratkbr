import { z } from "zod";
import { findPantherpayCharge, getPantherpayCredentials } from "./pantherpay.server";
import { paymentAmountMatches } from "./payment-validation";
import { sameToken } from "./kirvus.server";

type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
const notification = z.object({ type: z.literal("transaction"), objectId: z.string().regex(/^[1-9]\d{0,19}$/) });
type Effects = {
  lookup: (id: string) => Promise<{ paid: boolean; status: string; amount: number }>;
  observe: (orderId: string, outcome: string) => Promise<void>;
  confirm: (orderId: string) => Promise<void>;
};
export async function handlePantherpayWebhook(request: Request, client: AdminClient, effects?: Effects) {
  const token = new URL(request.url).searchParams.get("t");
  if (!token || !/^[a-f0-9]{48}$/.test(token)) return new Response("aviso não autorizado", { status: 401 });
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 32_768) return new Response("aviso muito grande", { status: 413 });
    body = JSON.parse(raw);
  } catch { return new Response("aviso inválido", { status: 400 }); }
  const parsed = notification.safeParse(body);
  if (!parsed.success) return new Response("aviso inválido", { status: 400 });
  const { data: order, error } = await client.from("pix_orders")
    .select("id,amount,provider_webhook_token").eq("provider", "pantherpay").eq("charge_id", parsed.data.objectId).maybeSingle();
  if (error) return new Response("indisponível", { status: 503 });
  if (!order) return new Response("ok");
  if (!order.provider_webhook_token || !sameToken(order.provider_webhook_token, token)) return new Response("aviso não autorizado", { status: 401 });
  try {
    let verified = effects;
    if (!verified) {
      const creds = await getPantherpayCredentials(client);
      if (!creds) return new Response("indisponível", { status: 503 });
      const { observePayment } = await import("./payment-observation.server");
      const { confirmOrderPaid } = await import("./pix-confirm.server");
      verified = {
        lookup: id => findPantherpayCharge(creds, id),
        observe: (id, outcome) => observePayment(client, id, "pantherpay", "webhook_lookup", outcome),
        confirm: async id => { await confirmOrderPaid(client, id); },
      };
    }
    // No signature exists: body.data/status/url are NEVER payment authority.
    // Always look up even paid orders to receive refunds and MED reversals.
    const charge = await verified.lookup(parsed.data.objectId);
    if ((charge.paid || charge.status === "refunded" || charge.status === "charged_back") && !paymentAmountMatches(Number(order.amount), charge.amount)) {
      await verified.observe(order.id, "amount_mismatch");
      return new Response("valor divergente", { status: 409 });
    }
    await verified.observe(order.id, charge.paid ? "paid_lookup" : charge.status);
    if (charge.paid) await verified.confirm(order.id);
    return new Response("ok");
  } catch { return new Response("erro ao conferir", { status: 502 }); }
}