import { createFileRoute } from "@tanstack/react-router";

// 1x1 transparent GIF.
const PIXEL = Uint8Array.from(atob("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"), c => c.charCodeAt(0));

export const Route = createFileRoute("/api/public/email/open/$token")({
  server: { handlers: {
    GET: async ({ params }) => {
      // The token is the only input; it is random per send and only appears in that buyer's email.
      if (/^[a-f0-9]{64}$/.test(params.token)) {
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          await supabaseAdmin.rpc("record_order_email_engagement", { _token: params.token, _kind: "open" });
        } catch { /* The image must always load, even if counting fails. */ }
      }
      return new Response(PIXEL, { headers: {
        "Content-Type": "image/gif",
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        "Referrer-Policy": "no-referrer",
      } });
    },
  } },
});
