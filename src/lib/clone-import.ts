/**
 * Converts what the TikTok extension captures (or a full product JSON pasted by the
 * admin) into one row of the public `products` table. Pure: shared by the admin
 * importer and the extension endpoint, and covered by tests.
 */
export type ProductRow = {
  id: string;
  title: string;
  short_name: string | null;
  images: string[];
  price: number;
  original_price: number | null;
  discount_percent: number;
  rating: number;
  rating_count: number;
  sold_count: number;
  delivery_date: string;
  shipping_fee: number;
  free_shipping: boolean;
  variations: { name: string; image: string; images?: string[]; price?: number; original_price?: number }[];
  reviews: { name: string; stars: number; text: string; photos?: string[]; date?: string; avatar?: string }[];
  source_url: string | null;
  category: string;
  description: string | null;
  specs: { label: string; value: string }[];
  store_name: string | null;
  differentials: string[];
  warranty: string[];
};

const MAX_IMAGES = 15;

/** "R$ 1.234,56" → 1234.56 */
export function parseBrl(text: string): number | null {
  const m = text.replace(/\s/g, "").match(/R?\$?(\d{1,3}(?:\.\d{3})*|\d+)(?:,(\d{1,2}))?/);
  if (!m) return null;
  const n = Number(`${m[1]!.replace(/\./g, "")}.${m[2] ?? "0"}`);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

/** Drops avatars/icons (100x100 crops) and keeps unique http(s) images. */
export function cleanImages(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    if (typeof raw !== "string" || !/^https?:\/\//.test(raw)) continue;
    if (/cropcenter:100:100|avatar|icon|-avt-/.test(raw)) continue;
    const key = raw.split("?")[0]!;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(raw);
    if (out.length >= MAX_IMAGES) break;
  }
  return out;
}

export function slugId(title: string, url?: string | null): string {
  const base = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "produto";
  const digits = (url ?? "").match(/(\d{6,})/)?.[1]?.slice(-4) ?? Math.floor(1000 + Math.random() * 9000).toString();
  return `ref-${base}-${digits}`;
}

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown): number => {
  if (typeof v === "number") return Number.isFinite(v) ? v : NaN;
  if (typeof v !== "string") return NaN;
  const m = v.replace(/\s/g, "").match(/([\d.,]+)([kK]|mil)?/);
  if (!m) return NaN;
  const n = Number(m[1]!.replace(/\.(?=\d{3}\b)/g, "").replace(",", "."));
  return m[2] ? n * 1000 : n;
};

export function toProductRow(input: unknown): ProductRow {
  if (!input || typeof input !== "object") throw new Error("Conteúdo inválido: envie o JSON do produto.");
  const o = input as Record<string, unknown>;
  const title = str(o["title"], 200);
  if (title.length < 3) throw new Error("O produto precisa de um título.");

  const sourceUrl = str(o["url"] ?? o["sourceUrl"] ?? o["source_url"], 1000) || null;
  const images = cleanImages(o["images"]);
  if (images.length === 0) throw new Error("Nenhuma foto válida encontrada no produto.");

  // Prices: full JSON has price/originalPrice; extension sends a list of "R$ x" strings.
  let price = num(o["price"]);
  let original = num(o["originalPrice"] ?? o["original_price"]);
  if (!(price > 0) && Array.isArray(o["prices"])) {
    const values = (o["prices"] as unknown[]).map((p) => (typeof p === "string" ? parseBrl(p) : null)).filter((n): n is number => n !== null);
    if (values.length) {
      price = Math.min(...values);
      const higher = values.filter((v) => v > price);
      original = higher.length ? Math.max(...higher) : NaN;
    }
  }
  if (!(price > 0)) throw new Error("Não encontrei o preço do produto.");
  const originalPrice = original > price ? Math.round(original * 100) / 100 : null;
  const discount = originalPrice ? Math.round((1 - price / originalPrice) * 100) : 0;

  const variations = Array.isArray(o["variations"])
    ? (o["variations"] as Record<string, unknown>[]).slice(0, 20).map((v, i) => {
        const vImages = cleanImages(v?.["images"]);
        const img = cleanImages([v?.["image"]])[0] ?? vImages[0] ?? images[0]!;
        const variationPrice = num(v?.["price"]);
        const variationOriginal = num(v?.["originalPrice"] ?? v?.["original_price"]);
        return {
          name: str(v?.["name"], 80) || `Opção ${i + 1}`,
          image: img,
          ...(vImages.length ? { images: vImages } : {}),
          ...(variationPrice > 0 ? { price: Math.round(variationPrice * 100) / 100 } : {}),
          ...(variationOriginal > variationPrice && variationPrice > 0 ? { original_price: Math.round(variationOriginal * 100) / 100 } : {}),
        };
      })
    : [];

  const reviewSource = Array.isArray(o["reviews"]) ? o["reviews"] : [];
  const reviews = (reviewSource as unknown[]).slice(0, 30).map((r) => {
    if (!r || typeof r !== "object") return null;
    const rr = (r ?? {}) as Record<string, unknown>;
    const stars = num(rr["stars"] ?? rr["rating"]);
    if (!(stars >= 1 && stars <= 5)) return null;
    const photos = cleanImages(rr["photos"]);
    const date = str(rr["date"], 80);
    const avatar = str(rr["avatar"], 1000);
    return { name: str(rr["name"], 60) || "Comprador", stars, text: str(rr["text"], 600), ...(photos.length ? { photos } : {}), ...(date ? { date } : {}), ...(/^https?:\/\//.test(avatar) ? { avatar } : {}) };
  }).filter((r): r is NonNullable<typeof r> => r !== null && r.text.length > 0);

  const rating = num(o["rating"]);
  const shipping = num(o["shippingFee"] ?? o["shipping_fee"]);
  return {
    id: str(o["id"], 80).replace(/[^a-z0-9-]/gi, "") || slugId(title, sourceUrl),
    title,
    short_name: str(o["shortName"] ?? o["short_name"], 60) || null,
    images,
    price: Math.round(price * 100) / 100,
    original_price: originalPrice,
    discount_percent: discount,
    rating: rating >= 1 && rating <= 5 ? Math.round(rating * 10) / 10 : 4.8,
    rating_count: Math.max(0, Math.round(num(o["ratingCount"] ?? o["rating_count"]) || 0)),
    sold_count: Math.max(0, Math.round(num(o["soldCount"] ?? o["sold_count"]) || 0)),
    delivery_date: str(o["deliveryDate"] ?? o["delivery_date"], 80) || "em até 7 dias úteis",
    shipping_fee: shipping > 0 ? shipping : 0,
    free_shipping: !(shipping > 0),
    variations,
    reviews,
    source_url: sourceUrl,
    category: str(o["category"], 60) || "Geral",
    description: cleanDescription(str(o["description"], 5000)),
    specs: Array.isArray(o["specs"])
      ? (o["specs"] as Record<string, unknown>[]).slice(0, 30).map((x) => ({ label: str(x?.["label"], 60), value: str(x?.["value"], 200) })).filter((x) => x.label && x.value)
      : [],
    store_name: str(o["storeName"] ?? o["store_name"], 80) || null,
    differentials: Array.isArray(o["differentials"]) ? o["differentials"].slice(0, 20).map((item) => str(item, 500)).filter(Boolean) : [],
    warranty: Array.isArray(o["warranty"]) ? o["warranty"].slice(0, 20).map((item) => str(item, 500)).filter(Boolean) : [],
  };
}

/** Descarta textos genéricos do TikTok que não são a descrição do produto. */
export function cleanDescription(t: string | null | undefined): string | null {
  const v = (t ?? "").trim();
  if (!v) return null;
  if (/siga suas contas favoritas|explore novas tend[eê]ncias|crie seus pr[oó]prios v[ií]deos|follow your favorite accounts/i.test(v)) return null;
  return v;
}
