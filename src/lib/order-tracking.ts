export const shipmentStatuses = ["preparacao", "enviado", "recebido_transportadora", "transito", "distribuicao", "saiu_entrega", "entregue"] as const;
export const shipmentLabels: Record<string, string> = {
  realizado: "Pedido realizado", pago: "Pagamento confirmado", preparacao: "Pedido em preparação",
  enviado: "Pedido enviado", recebido_transportadora: "Pacote recebido pela transportadora",
  transito: "Em trânsito", distribuicao: "Chegou à unidade de distribuição",
  saiu_entrega: "Saiu para entrega", entregue: "Pedido entregue",
};
export function hasVerifiedPayment(order: { status: string; payment_verified_at: string | null }) {
  return order.status === "pago" && Boolean(order.payment_verified_at);
}
export function safeTrackingUrl(value: string) {
  if (!value.trim()) return null;
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.hostname === "localhost" || /^[\d.:]+$/.test(url.hostname)) throw new Error("Use um link público e seguro (https) da transportadora.");
  return url.href;
}
export async function trackingTokenHash(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, "0")).join("");
}
export async function trackingAccessMatches(token: string, hash: string | null) {
  return /^[a-f0-9]{64}$/.test(token) && Boolean(hash) && await trackingTokenHash(token) === hash;
}

/** Existing checkout tokens stay valid; otherwise only a random hash is stored so server-side email recovery still works. */
export async function trackingAccessHashForOrder(token?: string | null) {
  const source = token && /^[a-f0-9]{64}$/.test(token) ? token : Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, "0")).join("");
  return trackingTokenHash(source);
}
