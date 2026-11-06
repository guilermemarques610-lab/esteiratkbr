/** Envia pedido pago para a plataforma de rastreio (Trackr). Nunca lança erro. */
type Order = {
  id: string;
  amount: number;
  items: unknown;
  customer: Record<string, unknown> | null;
  email: string | null;
  paid_at?: string | null;
  created_at?: string | null;
};

export async function sendTrackrOrder(order: Order): Promise<void> {
  const url = process.env["TRACKR_WEBHOOK_URL"];
  if (!url || !/^https:\/\//.test(url)) return;
  const c = order.customer ?? {};
  const payload = {
    event: "order.paid",
    order_id: order.id,
    status: "paid",
    total: order.amount,
    currency: "BRL",
    paid_at: order.paid_at ?? new Date().toISOString(),
    created_at: order.created_at ?? null,
    customer: {
      name: c["name"] ?? c["nome"] ?? null,
      email: order.email ?? c["email"] ?? null,
      phone: c["phone"] ?? c["telefone"] ?? null,
      document: c["document"] ?? c["cpf"] ?? null,
      address: c["address"] ?? c,
    },
    items: order.items,
  };
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "manual",
      signal: ctrl.signal,
    });
    if (!res.ok) console.error("trackr webhook status", res.status);
  } catch (e) {
    console.error("trackr webhook falhou", (e as Error).name);
  } finally {
    clearTimeout(t);
  }
}
