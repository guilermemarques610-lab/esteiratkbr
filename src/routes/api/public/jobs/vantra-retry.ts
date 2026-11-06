import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
export const Route = createFileRoute("/api/public/jobs/vantra-retry")({
  server: { handlers: { POST: async ({ request }) => {
    const failure = await authenticateCronRequest(request);
    if (failure) return failure;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { deliverVantra } = await import("@/lib/vantra-delivery.server");
    await deliverVantra(supabaseAdmin, process.env['VANTRA_WEBHOOK_URL']);
    return Response.json({ ok: true });
  } } },
});