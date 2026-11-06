export interface LastOrder {
  /** Identificador do pedido pago. */
  id: string;
  /** Total cobrado no Pix, em reais. */
  total: number;
  /** E-mail informado no checkout, para onde vão rastreio e detalhes. */
  email: string;
}

const key = "lar-last-order-v1";
let fallback: LastOrder | null = null;

type OrderStorage = Pick<Storage, "getItem" | "setItem">;

export function parseLastOrder(raw: string | null): LastOrder | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const { id, total, email } = value as Record<string, unknown>;
    if (typeof id !== "string" || !id.trim()) return null;
    if (typeof total !== "number" || !Number.isFinite(total)) return null;
    if (typeof email !== "string") return null;
    return { id, total, email };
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

export function saveLastOrder(order: LastOrder, storage?: OrderStorage): void {
  fallback = { ...order };
  try {
    const target = storage ?? (typeof window === "undefined" ? null : window.sessionStorage);
    target?.setItem(key, JSON.stringify(order));
  } catch {
    /* Keep the in-memory order when session storage is unavailable. */
  }
}
