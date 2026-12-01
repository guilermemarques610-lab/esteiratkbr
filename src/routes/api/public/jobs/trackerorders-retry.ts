import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { z } from "zod";

export const Route = createFileRoute("/api/public/jobs/trackerorders-retry")({
  server: { handlers: { POST: async ({ request }) => {
    const denied = await authenticateCronRequest(request);
    if (denied) return denied;
    let body: unknown;
    try { body = await request.json(); } catch { return new Response("invalid", { status: 400 }); }
    if (!z.object({}).strict().safeParse(body).success) return new Response("invalid", { status: 400 });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { deliverTrackerOrders } = await import("@/lib/trackerorders.server");
    const { finishNoncriticalTask } = await import("@/lib/background-task.server");
    await finishNoncriticalTask(deliverTrackerOrders(supabaseAdmin));
    return Response.json({ ok: true });
  } } },
});