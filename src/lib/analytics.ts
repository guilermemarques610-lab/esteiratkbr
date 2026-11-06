import { useEffect } from "react";
import { captureClickIds } from "@/lib/tiktok";
import { recordStoreEvent, recordVisitGeo, recordPresence } from "@/lib/analytics.functions";
import { needsNewVisit, visitDay } from "@/lib/visit-session";

import { SESSION_IDLE_MS } from "./analytics-rules";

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

export function getVisitorId(): string {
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

let visitSession: { id: string; visitor: string; seen: number } | null = null;
/** Short-lived same-origin handoff; no analytics identity in campaign URLs. */
export function prepareVerificationHandoff() {
  const session = { id: getSessionId(), visitor: getVisitorId(), seen: Date.now() };
  try { window.localStorage.setItem("store-verification-handoff", JSON.stringify(session)); } catch { /* no cross-tab storage: remain same-tab */ }
  return session;
}
export function getSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  const visitor = getVisitorId();
  try { visitSession = JSON.parse(window.sessionStorage.getItem("store-visit-v2") ?? "null"); } catch { /* memory fallback */ }
  if (window.location.pathname === "/produto") {
    try {
      const handoff = JSON.parse(window.localStorage.getItem("store-verification-handoff") ?? "null");
      if (handoff && typeof handoff.id === "string" && handoff.visitor === visitor && Date.now() - handoff.seen < 60_000 && (!visitSession || visitSession.id === handoff.id)) visitSession = handoff;
      window.localStorage.removeItem("store-verification-handoff");
    } catch { /* memory fallback */ }
  }
  if (!visitSession || visitSession.visitor !== visitor || Date.now() - visitSession.seen >= SESSION_IDLE_MS) {
    visitSession = { id: crypto.randomUUID(), visitor, seen: Date.now() };
    maxScroll = 0; activeSeconds = 0; lastTick = Date.now();
  }
  visitSession.seen = Date.now();
  try { window.sessionStorage.setItem("store-visit-v2", JSON.stringify(visitSession)); } catch { /* memory fallback */ }
  return visitSession.id;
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
  if (document.visibilityState !== "visible") return;
  try {
    const sessionId = getSessionId();
    tickTime();
    maxScroll = Math.max(maxScroll, scrollDepth());
    const ids = captureClickIds();
    await recordPresence({ data: {
      sessionId, visitorId: getVisitorId(), stage, path: window.location.pathname,
      referrer: document.referrer || "", scroll: maxScroll, seconds: activeSeconds, device: deviceKind(), attribution: ids,
    } });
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
        visitorId: getVisitorId(), attribution: captureClickIds(), referrer: document.referrer, device: deviceKind(),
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
    const timer = window.setInterval(() => void ping(stage), 15_000);
    let scrollTimer: number | null = null;
    const onScroll = () => {
      maxScroll = Math.max(maxScroll, scrollDepth());
      if (scrollTimer !== null) return;
      scrollTimer = window.setTimeout(() => {
        scrollTimer = null;
        void ping(stage);
      }, 5000);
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

/** Verification activity refreshes last_seen without pretending to view a product. */
export function useVerificationPresence() {
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") void logStoreEvent("VerificationHeartbeat"); };
    refresh();
    const timer = window.setInterval(refresh, 15_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, []);
}

export type PixItem = { title: string; quantity: number; price: number };

// Pedidos Pix são criados e confirmados exclusivamente no servidor
// (src/lib/pix.functions.ts e o webhook da Speed Pag). O navegador não
// pode mais registrar nem marcar pedidos como pagos.
