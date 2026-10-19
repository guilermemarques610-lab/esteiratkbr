import { createServerFn } from "@tanstack/react-start";

const ALLOWED_EVENTS = new Set([
  "ViewContent",
  "ClickButton",
  "AddToCart",
  "InitiateCheckout",
  "AddPaymentInfo",
  "PlaceAnOrder",
  "CompletePayment",
  "SelectColor",
  "VerificationView",
  "VerificationContinue",
]);

type StoreEventInput = {
  sessionId: string;
  name: string;
  path: string;
  value?: number;
};

/** Registra ações públicas sem liberar a tabela nem funções privilegiadas ao navegador. */
export const recordStoreEvent = createServerFn({ method: "POST" })
  .inputValidator((input: StoreEventInput) => {
    const sessionId = String(input?.sessionId ?? "").slice(0, 100);
    const name = String(input?.name ?? "").slice(0, 60);
    const path = String(input?.path ?? "").slice(0, 300);
    // Etapas detalhadas do checkout: "Etapa:endereco_salvo", "Campo:cep", "ErroCampo:cpf"...
    const isStep = /^(Etapa|Campo|ErroCampo):[a-z0-9_-]{2,40}$/i.test(name);
    if (!sessionId || (!ALLOWED_EVENTS.has(name) && !isStep)) throw new Error("Evento inválido.");
    const numericValue = Number(input?.value);
    return {
      sessionId,
      name,
      path,
      ...(Number.isFinite(numericValue) ? { value: numericValue } : {}),
    };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("analytics_events").insert({
      session_id: data.sessionId,
      name: data.name,
      path: data.path,
      ...(data.value !== undefined ? { value: data.value } : {}),
    });
    if (error) throw error;
    return { ok: true };
  });

const BOT_RE =
  /bot|crawler|spider|crawling|facebookexternalhit|whatsapp|telegrambot|discordbot|headlesschrome|phantom|pingdom|uptimerobot|site24x7|curl\/|python-requests|axios\//i;

/** Grava país, estado, cidade e se a visita parece robô. Roda uma vez por visitante. */
export const recordVisitGeo = createServerFn({ method: "POST" })
  .inputValidator((input: { sessionId?: string }) => {
    const sessionId = String(input?.sessionId ?? "").slice(0, 100);
    if (!sessionId) throw new Error("Sessão inválida.");
    return { sessionId };
  })
  .handler(async ({ data }) => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const headers = getRequest().headers;
    const ua = headers.get("user-agent") ?? "";
    const isBot = BOT_RE.test(ua);
    const ip =
      headers.get("cf-connecting-ip") ??
      headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      "";

    let country = headers.get("cf-ipcountry") ?? "";
    let region = "";
    let city = "";

    if (ip && !isBot) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4000);
        const res = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
          signal: controller.signal,
        });
        clearTimeout(timeout);
        if (res.ok) {
          const geo = (await res.json()) as {
            country_code?: string;
            region_code?: string;
            region?: string;
            city?: string;
          };
          country = country || geo.country_code || "";
          region = (geo.region_code || geo.region || "").slice(0, 60);
          city = (geo.city || "").slice(0, 80);
        }
      } catch {
        /* sem geo não quebra nada */
      }
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("analytics_sessions")
      .update({
        country: country.slice(0, 8),
        region,
        city,
        is_bot: isBot,
      } as never)
      .eq("session_id", data.sessionId);
    return { ok: true };
  });