import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/webhooks/pantherpay")({
  server: { handlers: {
    POST: async ({ request }) => {
      // Reject anonymous probes before loading the privileged client.
      if (!/^[a-f0-9]{48}$/.test(new URL(request.url).searchParams.get("t") ?? "")) return new Response("aviso não autorizado", { status: 401 });
      const { handlePantherpayWebhook } = await import("@/lib/pantherpay-webhook.server");
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      return handlePantherpayWebhook(request, supabaseAdmin);
    },
  } },
});