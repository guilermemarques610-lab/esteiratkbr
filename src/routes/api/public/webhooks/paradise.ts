import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const notification = z.object({
  transaction_id: z.union([z.string(), z.number()]).transform(String).pipe(z.string().regex(/^[a-zA-Z0-9_-]{1,160}$/)),
  status: z.string().max(40).optional(),
}).passthrough();

export const Route = createFileRoute("/api/public/webhooks/paradise")({
  server: { handlers: {
    POST: async ({ request }) => {
      let parsed;
      try { parsed = notification.safeParse(JSON.parse(await request.text())); } catch { return new Response("payload inválido", { status: 400 }); }
      if (!parsed.success) return new Response("aviso inválido", { status: 400 });
      if (parsed.data.status && parsed.data.status.toLowerCase() !== "approved") return new Response("ok");
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: order } = await supabaseAdmin.from("pix_orders").select("id,status,amount,charge_id")
        .eq("provider", "paradise").eq("charge_id", parsed.data.transaction_id).maybeSingle();
      if (!order) return new Response("ok");
      // Aviso sem assinatura: status e valor só valem após consulta autenticada à Paradise.
      const { confirmByLookup } = await import("@/lib/provider-webhook.server");
      const { acknowledgeLulapayWebhook } = await import("@/lib/lulapay.server");
      return acknowledgeLulapayWebhook(request, confirmByLookup(supabaseAdmin, "paradise", order));
    },
  } },
});
