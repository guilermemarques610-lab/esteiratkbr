import { createFileRoute } from "@tanstack/react-router";
import { toProductRow } from "@/lib/clone-import";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, x-clone-key",
};

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function authorized(request: Request) {
  const expected = process.env['CLONE_IMPORT_KEY'];
  const given = request.headers.get("x-clone-key") ?? "";
  return !!expected && expected.length >= 8 && timingSafeEqual(given, expected);
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

/** Receives products from the Chrome extension. Only callers holding CLONE_IMPORT_KEY can write. */
export const Route = createFileRoute("/api/public/clone-import")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: cors }),
      GET: async ({ request }) => (authorized(request) ? json({ ok: true }) : json({ ok: false, error: "Chave inválida" }, 401)),
      POST: async ({ request }) => {
        if (!authorized(request)) return json({ ok: false, error: "Chave inválida" }, 401);
        const text = await request.text();
        if (text.length > 500_000) return json({ ok: false, error: "Conteúdo grande demais" }, 413);
        let row;
        try { row = toProductRow(JSON.parse(text)); }
        catch (e) { return json({ ok: false, error: e instanceof Error ? e.message : "Conteúdo inválido" }, 400); }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.from("products").upsert(row, { onConflict: "id" });
        if (error) return json({ ok: false, error: "Não foi possível salvar" }, 500);
        const url = new URL(request.url);
        return json({ ok: true, product_id: row.id, url: `${url.origin}/produto?id=${encodeURIComponent(row.id)}` });
      },
    },
  },
});
