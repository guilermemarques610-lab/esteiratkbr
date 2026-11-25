import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/jobs/stone-pix-audit")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const failure = await authenticateCronRequest(request);
        if (failure) return failure;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { runStoneAuditBatch } = await import("@/lib/stone-pix-audit.server");
        const result = await runStoneAuditBatch(supabaseAdmin, 12);
        return Response.json({ ok: true, ...result });
      },
    },
  },
});
