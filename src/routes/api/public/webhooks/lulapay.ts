import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const notification = z.object({
  event: z.enum(["pix.created", "pix.paid", "pix.canceled"]),
  account: z.string().max(160).optional(),
  charge: z.object({
    id: z.string().regex(/^[a-zA-Z0-9_-]+$/).min(1).max(160),
    external_id: z.string().max(160).optional(),
    status: z.string().max(40).optional(),
  }).passthrough(),
}).passthrough();

export const Route = createFileRoute("/api/public/webhooks/lulapay")({
  server: { handlers: {
    POST: async ({ request }) => {
      const raw = await request.text();
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { getLulapayCredentials, verifyLulapaySignature } = await import("@/lib/lulapay.server");
      const creds = await getLulapayCredentials(supabaseAdmin).catch(() => null);
      if (!creds) return new Response("indisponível", { status: 503 });
      if (!(await verifyLulapaySignature(creds.secretKey, request.headers.get("x-lulapay-signature"), raw))) {
        return new Response("assinatura inválida", { status: 400 });
      }
      let parsed;
      try { parsed = notification.safeParse(JSON.parse(raw)); } catch { return new Response("payload inválido", { status: 400 }); }
      if (!parsed.success) return new Response("aviso inválido", { status: 400 });
      if (parsed.data.event === "pix.created") return new Response("ok");
      const { data: order } = await supabaseAdmin.from("pix_orders").select("id,status,amount,charge_id")
        .eq("provider", "lulapay").eq("charge_id", parsed.data.charge.id).maybeSingle();
      if (!order) return new Response("ok");
      // Mesmo com HMAC válido, status e valor são confirmados por consulta autenticada.
      const { confirmByLookup } = await import("@/lib/provider-webhook.server");
      const { acknowledgeLulapayWebhook } = await import("@/lib/lulapay.server");
      return acknowledgeLulapayWebhook(request, confirmByLookup(supabaseAdmin, "lulapay", order));
    },
  } },
});
