import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
// FreePay não assina avisos: nunca confiamos no corpo. Com token (?t=) do pedido, conferimos o token;
// sem token (URL geral do painel), aceitamos com limite de 15 s por pedido. Em ambos, só a consulta autenticada confirma.
const notification = z.object({ Id: z.string().regex(/^[a-zA-Z0-9_-]+$/).min(1).max(160) }).passthrough();
export const Route = createFileRoute("/api/public/webhooks/freepay")({
  server: { handlers: {
    POST: async ({ request }) => {
      let payload;
      try { payload = await request.json(); } catch { return new Response("payload inválido", { status: 400 }); }
      const parsed = notification.safeParse(payload);
      if (!parsed.success) return new Response("ok"); // transferências e formatos alheios
      const token = new URL(request.url).searchParams.get("t") ?? "";
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: order } = await supabaseAdmin.from("pix_orders").select("id,status,amount,charge_id,provider_webhook_token,provider_checked_at")
        .eq("provider", "freepay").eq("charge_id", parsed.data.Id).maybeSingle();
      if (!order) return new Response("ok");
      const { sameToken } = await import("@/lib/kirvus.server");
      if (token) {
        if (!order.provider_webhook_token || !sameToken(order.provider_webhook_token, token)) return new Response("token inválido", { status: 401 });
      } else if (order.status !== "pago" && order.provider_checked_at && Date.now() - new Date(order.provider_checked_at).getTime() < 15_000) {
        return new Response("aguarde", { status: 429 });
      }
      const { confirmByLookup } = await import("@/lib/provider-webhook.server");
      return confirmByLookup(supabaseAdmin, "freepay", order);
    },
  } },
});
