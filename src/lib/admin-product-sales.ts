import { inAnalyticsWindow } from "./analytics-rules";
import { shortItemName } from "./order-item-summary";

type SalesOrder = {
  id: string;
  status: string;
  payment_verified_at: string | null;
  paid_at: string | null;
  items: unknown;
};

/** Aggregate verified sales by product, combining variants and counting orders separately from units. */
export function productSales(orders: SalesOrder[], since: string, until: string) {
  const products = new Map<string, { name: string; units: number; orders: number }>();
  const seen = new Set<string>();
  for (const order of orders) {
    if (seen.has(order.id) || order.status !== "pago" || !order.payment_verified_at || !order.paid_at || !inAnalyticsWindow(order.paid_at, since, until)) continue;
    seen.add(order.id);
    const names = new Set<string>();
    for (const raw of Array.isArray(order.items) ? order.items : []) {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
      const item = raw as Record<string, unknown>;
      const name = shortItemName(item);
      const key = name.toLocaleLowerCase("pt-BR").replace(/\s+/g, " ").trim();
      const quantity = Number(item["quantity"]);
      if (!name || !Number.isInteger(quantity) || quantity <= 0) continue;
      const row = products.get(key) ?? { name, units: 0, orders: 0 };
      row.units += quantity;
      if (!names.has(key)) row.orders += 1;
      names.add(key);
      products.set(key, row);
    }
  }
  return [...products.values()].sort((a, b) => b.units - a.units || a.name.localeCompare(b.name, "pt-BR"));
}