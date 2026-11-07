/** Browser-safe: turns a stored order snapshot into the short product summary shown in admin lists. */
import { product, products } from "@/data/products";

const CATALOG = [...products, product];

const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

const SMALL_WORDS = /^(de|da|do|das|dos|e|em|para|com|a|o|as|os|até)$/i;

/** Last resort for items outside the catalog: keep the first words of the name, without the marketing tail. */
function shortFromTitle(title: string) {
  const head = (normalize(title).split("—")[0] ?? "").split(" - ")[0]?.trim() ?? "";
  return head
    .split(" ")
    .filter(Boolean)
    .slice(0, 3)
    .map((word, i) => (i > 0 && SMALL_WORDS.test(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(" ");
}

/** Short name of one snapshot item: catalog name when known, trimmed title otherwise. */
export function shortItemName(item: Record<string, unknown>): string {
  const id = typeof item["id"] === "string" ? item["id"] : "";
  const title = typeof item["title"] === "string" ? item["title"] : "";
  const base = id.replace(/-\d+$/, "");
  const byId = CATALOG.find((p) => p.id === id)?.shortName ?? CATALOG.find((p) => p.id === base)?.shortName;
  if (byId) return byId;
  const byTitle = CATALOG.find((p) => normalize(p.title) === normalize(title))?.shortName;
  if (byTitle) return byTitle;
  return title ? shortFromTitle(title) : "";
}

/** "Esteira elétrica x2, Bicicleta spinning" — same product in two variants counts as one line. */
export function summarizeOrderItems(items: unknown): string {
  const list = Array.isArray(items) ? items.map(asRecord) : [];
  const totals = new Map<string, number>();
  for (const item of list) {
    const name = shortItemName(item);
    if (!name) continue;
    const qty = Math.max(1, Number(item["quantity"]) || 1);
    totals.set(name, (totals.get(name) ?? 0) + qty);
  }
  return [...totals].map(([name, qty]) => (qty > 1 ? `${name} x${qty}` : name)).join(", ");
}
