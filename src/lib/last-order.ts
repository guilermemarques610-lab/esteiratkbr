export interface LastOrder {
  /** Identificador do pedido pago. */
  id: string;
  /** Total cobrado no Pix, em reais. */
  total: number;
  /** E-mail informado no checkout, para onde vão rastreio e detalhes. */
  email: string;
  /** Acesso privado guardado apenas nesta aba, nunca em eventos de analytics. */
  trackingToken?: string;
  transactionId?: string;
  items?: { id: string; title: string; quantity: number; price: number }[];
}

const key = "lar-last-order-v1";
const historyKey = "lar-paid-orders-v1";
const trackingCandidateKey = "lar-tracking-candidate-v1";
let fallback: LastOrder | null = null;
let historyFallback: LastOrder[] = [];
let trackingCandidateFallback: LastOrder | null = null;

type OrderStorage = Pick<Storage, "getItem" | "setItem">;

export function parseLastOrder(raw: string | null): LastOrder | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const { id, total, email, trackingToken, items, transactionId } = value as Record<string, unknown>;
    if (typeof id !== "string" || !id.trim()) return null;
    if (typeof total !== "number" || !Number.isFinite(total)) return null;
    if (typeof email !== "string") return null;
    const validItems = Array.isArray(items) ? items.filter((item): item is NonNullable<LastOrder["items"]>[number] =>
      Boolean(item) && typeof item.id === "string" && typeof item.title === "string" &&
      Number.isInteger(item.quantity) && item.quantity > 0 && typeof item.price === "number" && Number.isFinite(item.price) && item.price >= 0,
    ).map(({ id, title, quantity, price }) => ({ id, title, quantity, price })) : undefined;
    return { id, total, email,
      ...(typeof transactionId === "string" ? { transactionId } : {}),
      ...(typeof trackingToken === "string" && /^[a-f0-9]{64}$/.test(trackingToken) ? { trackingToken } : {}),
      ...(validItems ? { items: validItems } : {}),
    };
  } catch {
    return null;
  }
}

export function readLastOrder(storage?: OrderStorage): LastOrder | null {
  try {
    const target = storage ?? (typeof window === "undefined" ? null : window.sessionStorage);
    if (target) return parseLastOrder(target.getItem(key));
  } catch {
    /* Storage may be blocked; the in-memory copy keeps the page working. */
  }
  return fallback ? { ...fallback } : null;
}

/** Keeps the generated Pix in this tab; the server still requires verified payment before opening it. */
export function saveTrackingCandidate(order: LastOrder, storage?: OrderStorage): void {
  trackingCandidateFallback = { ...order };
  try {
    const target = storage ?? (typeof window === "undefined" ? null : window.sessionStorage);
    target?.setItem(trackingCandidateKey, JSON.stringify(order));
  } catch {
    /* The in-memory candidate covers blocked storage during this navigation. */
  }
}

export function readTrackingCandidate(storage?: OrderStorage): LastOrder | null {
  try {
    const target = storage ?? (typeof window === "undefined" ? null : window.sessionStorage);
    if (target) return parseLastOrder(target.getItem(trackingCandidateKey));
  } catch {
    /* Fall back to the in-memory candidate. */
  }
  return trackingCandidateFallback ? { ...trackingCandidateFallback } : null;
}

export function saveLastOrder(order: LastOrder, storage?: OrderStorage): void {
  const history = readPaidOrders(storage).filter(previous => previous.id !== order.id);
  historyFallback = [...history, { ...order }];
  fallback = { ...order };
  if (trackingCandidateFallback?.id === order.id) trackingCandidateFallback = null;
  try {
    const target = storage ?? (typeof window === "undefined" ? null : window.sessionStorage);
    target?.setItem(key, JSON.stringify(order));
    target?.setItem(historyKey, JSON.stringify(historyFallback));
    if (readTrackingCandidate(target ?? undefined)?.id === order.id) target?.setItem(trackingCandidateKey, "");
  } catch {
    /* Keep the in-memory order when session storage is unavailable. */
  }
}

export function readPaidOrders(storage?: OrderStorage): LastOrder[] {
  try {
    const target = storage ?? (typeof window === "undefined" ? null : window.sessionStorage);
    if (target) {
      const raw = target.getItem(historyKey);
      if (!raw) {
        const last = readLastOrder(storage);
        return last ? [last] : [];
      }
      const entries: unknown = JSON.parse(raw);
      if (!Array.isArray(entries)) return [];
      return entries.flatMap(entry => {
        const parsed = parseLastOrder(JSON.stringify(entry));
        return parsed ? [parsed] : [];
      });
    }
  } catch {
    /* Aba sem storage continua funcionando sem expor o acesso na URL do funil. */
  }
  return historyFallback.map(order => ({ ...order }));
}

export function readTrackingRecoveryOrders(storage?: OrderStorage): LastOrder[] {
  const paid = readPaidOrders(storage);
  const candidate = readTrackingCandidate(storage);
  return candidate && !paid.some(order => order.id === candidate.id) ? [...paid, candidate] : paid;
}

export function paidOrderTrackingHash(order: LastOrder | null): string | null {
  if (!order?.trackingToken || !/^[a-f0-9]{64}$/.test(order.trackingToken)) return null;
  return `pedido=${encodeURIComponent(order.id)}&acesso=${order.trackingToken}`;
}
