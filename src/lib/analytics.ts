import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { captureClickIds } from "@/lib/tiktok";
import { recordStoreEvent, recordVisitGeo } from "@/lib/analytics.functions";
import { needsNewVisit, visitDay } from "@/lib/visit-session";

const GEO_KEY = "visitorGeoRecorded";

/** Grava país/estado/dispositivo da visita uma única vez por navegador. */
async function recordGeoOnce() {
  if (typeof window === "undefined") return;
  try {
    const sessionId = getSessionId();
    if (window.localStorage.getItem(GEO_KEY) === sessionId) return;
    await recordVisitGeo({ data: { sessionId } });
    window.localStorage.setItem(GEO_KEY, sessionId);
  } catch {
    /* tenta de novo na próxima visita */
  }
}

export type Stage = "produto" | "carrinho" | "checkout" | "pagamento";

const SESSION_KEY = "visitorSessionId";
const SESSION_DAY_KEY = "visitorSessionDay";
let memorySession: string | null = null;
let memoryDay: string | null = null;

export function getSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  const now = new Date();
  let id = memorySession;
  let day = memoryDay;
  try {
    id = window.localStorage.getItem(SESSION_KEY);
    day = window.localStorage.getItem(SESSION_DAY_KEY);
  } catch { /* Restricted webviews still receive an in-memory identity. */ }
  if (needsNewVisit(id, day, now)) {
    id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `s-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    day = visitDay(now);
    try {
      window.localStorage.setItem(SESSION_KEY, id);
      window.localStorage.setItem(SESSION_DAY_KEY, day);
    } catch { /* Do not prevent tracking when storage is unavailable. */ }
  }
  memorySession = id;
  memoryDay = day;
  return id ?? "unavailable";
}

function deviceKind(): string {
  if (typeof navigator === "undefined") return "";
  const ua = navigator.userAgent || "";
  if (/iPhone|iPod/i.test(ua)) return "iPhone";
  if (/iPad/i.test(ua)) return "iPad";
  if (/Android/i.test(ua)) return /Mobile/i.test(ua) ? "Android" : "Android tablet";
  return "Computador";
}

/** Quanto da página o visitante já viu (0-100). */
function scrollDepth(): number {
  if (typeof window === "undefined") return 0;
  const doc = document.documentElement;
  const total = Math.max(doc.scrollHeight, 1);
  const seen = Math.min(Math.max(window.scrollY + window.innerHeight, 0), total);
  return Math.round((seen / total) * 100);
}

let maxScroll = 0;
let activeSeconds = 0;
let lastTick = Date.now();

function tickTime() {
  const now = Date.now();
  if (typeof document === "undefined" || document.visibilityState === "visible") {
    activeSeconds += Math.min(Math.round((now - lastTick) / 1000), 60);
  }
  lastTick = now;
}

async function ping(stage: Stage) {
  try {
    tickTime();
    maxScroll = Math.max(maxScroll, scrollDepth());
    const ids = captureClickIds();
    await supabase.rpc("track_visit", {
      _session_id: getSessionId(),
      _stage: stage,
      _path: window.location.pathname,
      _referrer: document.referrer || "",
      _scroll: maxScroll,
      _seconds: activeSeconds,
      _device: deviceKind(),
      _utm: {
        utm_source: ids["utm_source"] ?? "",
        utm_campaign: ids["utm_campaign"] ?? "",
        utm_content: ids["utm_content"] ?? ids["src"] ?? "",
        ttclid: ids["ttclid"] ?? "",
      },
    });
  } catch {
    /* analytics never breaks the store */
  }
}

/** Registra uma ação da loja (ver produto, carrinho, checkout, Pix, pagamento). */
export async function logStoreEvent(name: string, value?: number) {
  if (typeof window === "undefined") return;
  try {
    await recordStoreEvent({
      data: {
        sessionId: getSessionId(),
        name: name.slice(0, 60),
        path: window.location.pathname,
        ...(typeof value === "number" && Number.isFinite(value) ? { value } : {}),
      },
    });
  } catch {
    /* ignore */
  }
}

/** Mantém o visitante marcado como "online" na etapa informada. */
export function usePresence(stage: Stage) {
  useEffect(() => {
    lastTick = Date.now();
    void ping(stage).then(() => recordGeoOnce());
    const timer = window.setInterval(() => void ping(stage), 5_000);
    let scrollTimer: number | null = null;
    const onScroll = () => {
      maxScroll = Math.max(maxScroll, scrollDepth());
      if (scrollTimer !== null) return;
      scrollTimer = window.setTimeout(() => {
        scrollTimer = null;
        void ping(stage);
      }, 1200);
    };
    const onVisible = () => {
      tickTime();
      if (document.visibilityState === "visible") void ping(stage);
    };
    const onLeave = () => void ping(stage);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pagehide", onLeave);
    return () => {
      window.clearInterval(timer);
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pagehide", onLeave);
      void ping(stage);
    };
  }, [stage]);
}

export type PixItem = { title: string; quantity: number; price: number };

// Pedidos Pix são criados e confirmados exclusivamente no servidor
// (src/lib/pix.functions.ts e o webhook da Speed Pag). O navegador não
// pode mais registrar nem marcar pedidos como pagos.
