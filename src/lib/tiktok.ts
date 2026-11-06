import { visitDay } from "./visit-session";
/**
 * Pixel do TikTok Ads.
 *
 * O ID do pixel é configurado no painel (/admin/pagamentos) e lido da tabela
 * tracking_settings. Nada aqui pode quebrar a loja: toda chamada é protegida.
 */

type TtqFn = {
  (...args: unknown[]): void;
  page: (...args: unknown[]) => void;
  track: (event: string, params?: Record<string, unknown>, options?: Record<string, unknown>) => void;
  identify: (params: Record<string, unknown>) => void;
  instance: (id: string) => TtqFn;
  load: (id: string, options?: Record<string, unknown>) => void;
  _i?: Record<string, unknown[]>;
  _t?: Record<string, number>;
  _o?: Record<string, unknown>;
  methods?: string[];
  setAndDefer?: (target: unknown, method: string) => void;
};

declare global {
  interface Window {
    ttq?: TtqFn;
    TiktokAnalyticsObject?: string;
  }
}

export type TikTokEvent =
  | "ViewContent"
  | "ClickButton"
  | "AddToCart"
  | "InitiateCheckout"
  | "AddPaymentInfo"
  | "PlaceAnOrder"
  | "CompletePayment"
  | "Search"
  | "AddToWishlist"
  | "Contact"
  | "SubmitForm"
  | "CompleteRegistration"
  | "Download"
  | "Subscribe";

const CLICK_ID_KEY = "tt_click_ids";
const EVENT_QUEUE_KEY = "tt_pending_events";
const CURRENCY = "BRL";

let memoryClickIds: ClickIds = {};
let memoryClickSeen = 0;
let loadedPixelId: string | null = null;
let testEventCode: string | null = null;

/* ── Quais eventos vão para o TikTok ───────────────────────────────── */

export type EventScope = "all" | "purchases";

const PURCHASE_EVENTS = new Set<TikTokEvent>(["PlaceAnOrder", "CompletePayment"]);
let eventScope: EventScope = "all";

/** Define se o pixel envia o funil inteiro ou somente as compras. */
export function setEventScope(scope: EventScope) {
  eventScope = scope === "purchases" ? "purchases" : "all";
}

function allowed(event: TikTokEvent) {
  return eventScope === "all" || PURCHASE_EVENTS.has(event);
}

/* ── Parâmetros de clique / anúncio (ttclid, utm, etc.) ─────────────── */

export type ClickIds = Record<string, string>;

const TRACKED_PARAMS = [
  "ttclid",
  "ttp",
  "tt_test_id",
  "fbclid",
  "gclid",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "utm_id",
  "sub1",
  "sub2",
  "sub3",
  "xcod",
  "src",
  "campaign_id",
  "adset_id",
  "ad_id",
];

/** Guarda os parâmetros da URL (cloaker/encurtador/redirect) para todo o funil. */
export function captureClickIds(): ClickIds {
  if (typeof window === "undefined") return {};
  const stored = readClickIds();
  const incoming = new URLSearchParams(window.location.search);
  if (TRACKED_PARAMS.some(key => incoming.has(key)) && TRACKED_PARAMS.some(key => incoming.has(key) && incoming.get(key) !== stored[key])) {
    for (const key of Object.keys(stored)) delete stored[key];
  }
  try {
    const params = new URLSearchParams(window.location.search);
    let changed = false;
    for (const key of TRACKED_PARAMS) {
      const value = params.get(key);
      if (value && value !== stored[key]) {
        stored[key] = value.slice(0, 512);
        changed = true;
      }
    }
    memoryClickIds = stored; memoryClickSeen = Date.now();
    if (changed) {
      window.sessionStorage.setItem(CLICK_ID_KEY, JSON.stringify(stored));
      window.sessionStorage.setItem(`${CLICK_ID_KEY}:seen`, String(Date.now()));
      window.sessionStorage.setItem(`${CLICK_ID_KEY}:day`, visitDay(new Date()));
    }
  } catch {
    /* ignore */
  }
  return stored;
}

export function readClickIds(): ClickIds {
  if (typeof window === "undefined") return {};
  try {
    const seen = Number(window.sessionStorage.getItem(`${CLICK_ID_KEY}:seen`) ?? 0);
    if (Date.now() - seen >= 30 * 60_000 || window.sessionStorage.getItem(`${CLICK_ID_KEY}:day`) !== visitDay(new Date())) return {};
    const raw = window.sessionStorage.getItem(CLICK_ID_KEY);
    if (raw) window.sessionStorage.setItem(`${CLICK_ID_KEY}:seen`, String(Date.now()));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? (parsed as ClickIds) : {};
  } catch {
    return Date.now() - memoryClickSeen < 30 * 60_000 ? { ...memoryClickIds } : {};
  }
}

/** Query string a ser preservada em links internos (redirects/cloaker). */
export function currentSearch(): string {
  if (typeof window === "undefined") return "";
  return window.location.search || "";
}

/* ── Carregamento do pixel ─────────────────────────────────────────── */

function bootstrapTtq() {
  if (typeof window === "undefined") return;
  if (window.ttq) return;
  // Snippet oficial do TikTok: ttq é um ARRAY (fila). Os métodos empilham
  // [método, ...args] nele e o events.js processa a fila ao carregar.
  window.TiktokAnalyticsObject = "ttq";
  const ttq = [] as unknown as TtqFn & unknown[];
  const methods = [
    "page", "track", "identify", "instances", "debug", "on", "off", "once",
    "ready", "alias", "group", "enableCookie", "disableCookie", "holdConsent",
    "revokeConsent", "grantConsent",
  ];
  ttq.methods = methods;
  ttq.setAndDefer = function (target: unknown, method: string) {
    (target as Record<string, unknown>)[method] = function (...args: unknown[]) {
      (target as unknown[]).push([method, ...args]);
    };
  };
  for (const method of methods) ttq.setAndDefer(ttq, method);
  ttq.instance = function (id: string) {
    const instance = (ttq._i?.[id] ?? []) as unknown as TtqFn;
    for (const method of methods) ttq.setAndDefer?.(instance, method);
    return instance;
  };
  ttq.load = function (id: string, options?: Record<string, unknown>) {
    const url = "https://analytics.tiktok.com/i18n/pixel/events.js";
    ttq._i = ttq._i ?? {};
    ttq._i[id] = [];
    (ttq._i[id] as unknown as { _u: string })._u = url;
    ttq._t = ttq._t ?? {};
    ttq._t[id] = Date.now();
    ttq._o = ttq._o ?? {};
    ttq._o[id] = options ?? {};
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.async = true;
    script.src = `${url}?sdkid=${id}&lib=ttq`;
    const first = document.getElementsByTagName("script")[0];
    if (first?.parentNode) first.parentNode.insertBefore(script, first);
    else document.head.appendChild(script);
  };
  window.ttq = ttq;
}

/** Inicia o pixel com o ID configurado no painel. Idempotente. */
export function loadTikTokPixel(pixelId: string, options?: { testEventCode?: string | null }) {
  if (typeof window === "undefined") return;
  const id = pixelId.trim();
  if (!id || loadedPixelId === id) return;
  testEventCode = options?.testEventCode?.trim() || null;
  try {
    bootstrapTtq();
    window.ttq?.load(id);
    loadedPixelId = id;
    captureClickIds();
    window.ttq?.page();
    flushQueue();
  } catch {
    /* ignore */
  }
}

export function isPixelReady() {
  return Boolean(loadedPixelId && typeof window !== "undefined" && window.ttq);
}

/* ── Envio de eventos ──────────────────────────────────────────────── */

type QueuedEvent = {
  event: TikTokEvent;
  params: Record<string, unknown>;
  customId?: string | undefined;
};
let queue: QueuedEvent[] = [];

function flushQueue() {
  if (!isPixelReady()) return;
  const pending = [...queue, ...readPersistedQueue()];
  queue = [];
  clearPersistedQueue();
  for (const item of pending) send(item.event, item.params, item.customId);
}

function readPersistedQueue(): QueuedEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(EVENT_QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as QueuedEvent[]) : [];
  } catch {
    return [];
  }
}

function clearPersistedQueue() {
  try {
    window.sessionStorage.removeItem(EVENT_QUEUE_KEY);
  } catch {
    /* ignore */
  }
}

function persist(item: QueuedEvent) {
  try {
    const list = [...readPersistedQueue(), item].slice(-20);
    window.sessionStorage.setItem(EVENT_QUEUE_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

function eventId(event: string) {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${event}-${rand}`;
}

function send(event: TikTokEvent, params: Record<string, unknown>, customId?: string) {
  if (PURCHASE_EVENTS.has(event)) return;
  try {
    const options: Record<string, unknown> = { event_id: customId || eventId(event) };
    if (testEventCode) options["test_event_code"] = testEventCode;
    window.ttq?.track(event, params, options);
  } catch {
    /* ignore */
  }
}

/** Dispara um evento padrão do TikTok Ads (guarda na fila se o pixel ainda não carregou). */
export async function trackTikTok(
  event: TikTokEvent,
  params: Record<string, unknown> = {},
  customId?: string,
) {
  if (typeof window === "undefined") return;
  if (PURCHASE_EVENTS.has(event)) return;
  // Registra a ação no analytics da loja mesmo quando o pixel está desligado.
  const analyticsWrite = import("@/lib/analytics")
    .then(async (m) => {
      const value = typeof params["value"] === "number" ? (params["value"] as number) : undefined;
      if (event !== "PlaceAnOrder" && event !== "CompletePayment") await m.logStoreEvent(event, value);
    })
    .catch(() => {});
  if (!allowed(event)) {
    await analyticsWrite;
    return;
  }
  const payload = { currency: CURRENCY, ...params };
  if (!isPixelReady()) {
    const item = { event, params: payload, customId };
    queue.push(item);
    persist(item);
    await analyticsWrite;
    return;
  }
  send(event, payload, customId);
  await analyticsWrite;
}

export function trackPageView() {
  if (!isPixelReady()) return;
  try {
    window.ttq?.page();
  } catch {
    /* ignore */
  }
}

/* ── Advanced matching ─────────────────────────────────────────────── */

async function sha256(value: string): Promise<string | undefined> {
  try {
    if (typeof crypto === "undefined" || !crypto.subtle) return undefined;
    const bytes = new TextEncoder().encode(value.trim().toLowerCase());
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return undefined;
  }
}

/** Envia e-mail/telefone com hash para melhorar a atribuição do TikTok Ads. */
export async function identifyTikTok(input: {
  email?: string | undefined;
  phone?: string | undefined;
  externalId?: string | undefined;
}) {
  if (typeof window === "undefined") return;
  const payload: Record<string, unknown> = {};
  if (input.email) payload["email"] = await sha256(input.email);
  if (input.phone) {
    const digits = input.phone.replace(/\D/g, "");
    if (digits.length >= 10) {
      payload["phone_number"] = await sha256(digits.startsWith("55") ? `+${digits}` : `+55${digits}`);
    }
  }
  if (input.externalId) payload["external_id"] = await sha256(input.externalId);
  if (Object.keys(payload).length === 0) return;
  try {
    if (isPixelReady()) window.ttq?.identify(payload);
  } catch {
    /* ignore */
  }
}

/* ── Helpers de e-commerce ─────────────────────────────────────────── */

export type TrackedProduct = {
  id: string;
  title: string;
  price: number;
  quantity?: number;
};

function contents(products: TrackedProduct[]) {
  return products.map((p) => ({
    content_id: p.id,
    content_type: "product",
    content_name: p.title,
    quantity: p.quantity ?? 1,
    price: p.price,
  }));
}

function total(products: TrackedProduct[]) {
  return Number(
    products.reduce((sum, p) => sum + p.price * (p.quantity ?? 1), 0).toFixed(2),
  );
}

export function trackViewContent(p: TrackedProduct) {
  trackTikTok("ViewContent", {
    contents: contents([p]),
    content_type: "product",
    content_id: p.id,
    content_name: p.title,
    value: total([p]),
  });
}

export function trackAddToCart(p: TrackedProduct) {
  trackTikTok("AddToCart", {
    contents: contents([p]),
    content_type: "product",
    content_id: p.id,
    content_name: p.title,
    quantity: p.quantity ?? 1,
    value: total([p]),
  });
}

export function trackInitiateCheckout(products: TrackedProduct[], value?: number) {
  return trackTikTok("InitiateCheckout", {
    contents: contents(products),
    content_type: "product",
    value: value ?? total(products),
  });
}

export function trackAddPaymentInfo(products: TrackedProduct[], value: number, method = "Pix") {
  trackTikTok("AddPaymentInfo", {
    contents: contents(products),
    content_type: "product",
    value,
    description: method,
  });
}

export function trackPlaceAnOrder(products: TrackedProduct[], value: number) {
  trackTikTok("PlaceAnOrder", {
    contents: contents(products),
    content_type: "product",
    value,
  });
}

export function trackCompletePayment(
  products: TrackedProduct[],
  value: number,
  orderId?: string | null,
) {
  trackTikTok(
    "CompletePayment",
    {
      contents: contents(products),
      content_type: "product",
      value,
    },
    orderId ? `order-${orderId}` : undefined,
  );
}

export function trackClickButton(name: string) {
  trackTikTok("ClickButton", { description: name });
}
