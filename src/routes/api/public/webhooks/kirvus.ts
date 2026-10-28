import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { paymentAmountMatches } from "@/lib/payment-validation";
import { kirvusMayCheck } from "@/lib/payment-providers";
const notification = z.object({
  event: z.string().max(60),
  token: z.string().max(300).optional(),
  transaction: z.object({ id: z.string().regex(/^[a-zA-Z0-9_-]+$/).min(1).max(160) }),
});
export const Route = createFileRoute("/api/public/webhooks/kirvus")({
  server: { handlers: {
    POST: async ({ request }) => {
      let payload;
      try { payload = await request.json(); } catch { return new Response("payload inválido", { status: 400 }); }
      const parsed = notification.safeParse(payload);
      if (!parsed.success) return new Response("aviso inválido", { status: 400 });
      // Only a paid notification can change an order; acknowledge the rest.
      if (parsed.data.event !== "TRANSACTION_PAID") return new Response("ok");
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: order } = await supabaseAdmin.from("pix_orders")
        .select("id,status,amount,created_at,provider_webhook_token,provider_checked_at")
        .eq("provider", "kirvus").eq("charge_id", parsed.data.transaction.id).maybeSingle();
      if (!order || order.status === "pago") return new Response("ok");
      const { getKirvusCredentials, findKirvusCharge, sameToken } = await import("@/lib/kirvus.server");
      if (order.provider_webhook_token) {
        if (!sameToken(order.provider_webhook_token, parsed.data.token)) return new Response("token inválido", { status: 401 });
      } else if (!kirvusMayCheck(new Date(0).toISOString(), order.provider_checked_at)) {
        // Without a stored token, limit lookups so forged calls cannot trigger polling blocks.
        return new Response("aguarde", { status: 429 });
      }
      const creds = await getKirvusCredentials(supabaseAdmin, false);
      if (!creds) return new Response("indisponível", { status: 503 });
      try {
        await supabaseAdmin.from("pix_orders").update({ provider_checked_at: new Date().toISOString() }).eq("id", order.id);
        // The callback is not trusted on its own: confirm status and amount with the provider.
        const charge = await findKirvusCharge(creds, parsed.data.transaction.id);
        if (!charge.paid) return new Response("ok");
        if (!paymentAmountMatches(Number(order.amount), charge.amount)) return new Response("valor divergente", { status: 409 });
        const { confirmOrderPaid } = await import("@/lib/pix-confirm.server");
        await confirmOrderPaid(supabaseAdmin, order.id);
        return new Response("ok");
      } catch { return new Response("erro ao conferir", { status: 502 }); }
    },
  } },
});
