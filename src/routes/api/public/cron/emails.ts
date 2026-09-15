import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/cron/emails")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const { processEmailQueue } = await import("@/lib/emails.server");
        const result = await processEmailQueue(50);
        return Response.json(result);
      },
    },
  },
});
