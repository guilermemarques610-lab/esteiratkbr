import { createServerFn } from "@tanstack/react-start";
import { journeyEventKey } from "./analytics-rules";

const ALLOWED_EVENTS = new Set(["ViewContent", "ClickButton", "AddToCart", "InitiateCheckout", "AddPaymentInfo", "SelectColor", "VerificationView", "VerificationContinue", "VerificationStarted", "VerificationCompleted", "VerificationCouponError", "VerificationHeartbeat", "OfferView", "FormStarted", "CheckoutContinue"]);
const BOT_RE = /bot|crawler|spider|crawling|facebookexternalhit|whatsapp|telegrambot|discordbot|headlesschrome|phantom|pingdom|uptimerobot|site24x7|curl\/|python-requests|axios\//i;
function cleanPath(value: string) { return (value.split(/[?#]/)[0] ?? "").slice(0, 300); }
function safeAttribution(input: Record<string, string> = {}) {
  return Object.fromEntries(Object.entries(input).filter(([k]) => /^(utm_[a-z_]+|ttclid|fbclid|gclid|campaign_id|adset_id|ad_id|src)$/.test(k)).map(([k,v]) => [k,String(v).slice(0,200)]));
}
function safeReferrer(value: string) { try { return new URL(value).origin; } catch { return ""; } }
async function requestIdentity() {
  const { getRequest } = await import("@tanstack/react-start/server");
  const request = getRequest();
  const ua = request.headers.get("user-agent") ?? "";
  const host = new URL(request.url).hostname;
  const origin = request.headers.get("origin") ?? "";
  const isTest = /localhost|127\.0\.0\.1|id-preview--|preview--/.test(`${host} ${origin}`) || request.headers.get("x-store-test") === "1";
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Outro";
  return { isBot: BOT_RE.test(ua), isTest, browser, country: request.headers.get("cf-ipcountry")?.slice(0,8) ?? "" };
}
function publicPath(path: string) { return !/^\/(admin|auth|rastreio|confirmacao|obrigado)/.test(path); }

type EventInput = { sessionId: string; name: string; path: string; value?: number; visitorId?: string; attribution?: Record<string, string>; referrer?: string; device?: string };
export const recordStoreEvent = createServerFn({ method: "POST" })
  .inputValidator((input: EventInput) => {
    const sessionId = String(input.sessionId ?? "");
    const name = String(input.name ?? "");
    const step = /^(Etapa|Campo|ErroCampo):[a-z0-9_-]{2,40}$/i.test(name);
    const offer = /^(Upsell|Upsell2|Downsell|Obrigado):(?:aberto|aceito|recusado)$/i.test(name);
    if (!/^[a-zA-Z0-9_-]{8,100}$/.test(sessionId) || (!ALLOWED_EVENTS.has(name) && !step && !offer)) throw new Error("Evento inválido.");
    return { sessionId, name, path: cleanPath(String(input.path ?? "")), visitorId: String(input.visitorId ?? sessionId).slice(0,100), attribution: safeAttribution(input.attribution), referrer: safeReferrer(input.referrer ?? ""), device: String(input.device ?? "").slice(0,40), value: typeof input.value === "number" && Number.isFinite(input.value) ? input.value : null };
  }).handler(async ({ data }) => {
    if (!publicPath(data.path)) return { ok: true };
    const identity = await requestIdentity();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: sessionError } = await supabaseAdmin.from("analytics_sessions").upsert({
      session_id: data.sessionId, visitor_id: data.visitorId, browser: identity.browser,
      is_bot: identity.isBot, is_test: identity.isTest, country: identity.country,
      entry_path: data.path, referrer: data.referrer, device: data.device,
      utm_source: data.attribution["utm_source"] ?? "", utm_campaign: data.attribution["utm_campaign"] ?? "",
      utm_content: data.attribution["utm_content"] ?? "", ttclid: data.attribution["ttclid"] ?? "", attribution: data.attribution,
    }, { onConflict: "session_id", ignoreDuplicates: true });
    if (sessionError) throw sessionError;
    const { error: activityError } = await supabaseAdmin.from("analytics_sessions").update({ last_seen: new Date().toISOString() }).eq("session_id", data.sessionId);
    if (activityError) throw activityError;
    if (data.name === "VerificationHeartbeat") return { ok: true };
    const { error } = await supabaseAdmin.from("analytics_events").upsert({
      session_id: data.sessionId, name: data.name, path: data.path, value: data.value,
      event_key: journeyEventKey(data.sessionId,data.name,data.path), source: "browser",
    }, { onConflict: "event_key", ignoreDuplicates: true });
    if (error) throw error;
    return { ok: true };
  });

export const recordVisitGeo = createServerFn({ method: "POST" })
  .inputValidator((input: { sessionId: string }) => ({ sessionId: String(input.sessionId).slice(0,100) }))
  .handler(async ({ data }) => {
    const identity = await requestIdentity();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("analytics_sessions").update({ country: identity.country, is_bot: identity.isBot, is_test: identity.isTest, browser: identity.browser }).eq("session_id",data.sessionId);
    if (error) throw error;
    return { ok: true };
  });

export const recordPresence = createServerFn({ method: "POST" })
  .inputValidator((input: { sessionId: string; visitorId: string; stage: string; path: string; referrer: string; scroll: number; seconds: number; device: string; attribution: Record<string,string> }) => {
    if (!/^[a-zA-Z0-9_-]{8,100}$/.test(input.sessionId) || !["produto","carrinho","checkout","pagamento"].includes(input.stage)) throw new Error("Visita inválida.");
    return { ...input, visitorId: String(input.visitorId).slice(0,100), path: cleanPath(input.path), referrer: safeReferrer(input.referrer), attribution: safeAttribution(input.attribution), scroll: Math.max(0,Math.min(100,Number(input.scroll)||0)), seconds: Math.max(0,Math.min(86400,Number(input.seconds)||0)), device: String(input.device).slice(0,40) };
  }).handler(async ({ data }) => {
    if (!publicPath(data.path)) return { ok: true };
    const identity = await requestIdentity();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("track_visit", { _session_id:data.sessionId, _stage:data.stage, _path:data.path, _referrer:data.referrer, _scroll:data.scroll, _seconds:data.seconds, _device:data.device, _utm:data.attribution });
    if (error) throw error;
    const { error: metadataError } = await supabaseAdmin.from("analytics_sessions").update({ visitor_id:data.visitorId, browser:identity.browser, is_bot:identity.isBot, is_test:identity.isTest, country:identity.country, attribution:data.attribution }).eq("session_id",data.sessionId);
    if (metadataError) throw metadataError;
    return { ok: true };
  });
