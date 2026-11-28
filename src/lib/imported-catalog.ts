import type { Database } from "@/integrations/supabase/types";
import type { Product } from "@/data/products";
import { cleanDescription } from "./clone-import";

export type ImportedProductRow = Database["public"]["Tables"]["products"]["Row"];

type ImportedVariation = {
  name?: unknown;
  image?: unknown;
  images?: unknown;
  price?: unknown;
  originalPrice?: unknown;
  original_price?: unknown;
};

type ImportedReview = {
  name?: unknown;
  date?: unknown;
  stars?: unknown;
  text?: unknown;
  avatar?: unknown;
  photos?: unknown;
  video?: unknown;
  videoPoster?: unknown;
  source?: unknown;
};

const registry = new Map<string, Product>();
const numberValue = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const textValue = (value: unknown, max = 300) => typeof value === "string" ? value.trim().slice(0, max) : "";
const list = <T,>(value: unknown): T[] => Array.isArray(value) ? value : [];
const imageList = (value: unknown) => [...new Set(list<unknown>(value).filter((item): item is string => typeof item === "string" && (/^https:\/\//.test(item) || item.startsWith("/__l5e/"))))].slice(0, 15);

/** Splits "Grupo: valor" into a photo variation and optional text-only groups. */
function groupVariations(list: ImportedVariation[], images: string[]) {
  if (!list.length) return { variations: images.length ? [{ name: "Padrão", image: images[0]!, images }] : [] };
  const groups = new Map<string, { name: string; image?: string; price?: number; originalPrice?: number }[]>();
  for (const variation of list.slice(0, 30)) {
    const raw = textValue(variation.name, 100) || "Padrão";
    const match = raw.match(/^([^:]{1,30}):\s*(.+)$/);
    const group = match?.[1]?.trim() ?? "";
    const name = match?.[2]?.trim() ?? raw;
    const imagesForVariation = imageList(variation.images);
    const image = imageList([variation.image])[0] ?? imagesForVariation[0];
    const price = numberValue(variation.price);
    const originalPrice = numberValue(variation.originalPrice ?? variation.original_price);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group)!.push({
      name,
      ...(image ? { image } : {}),
      ...(price > 0 ? { price } : {}),
      ...(originalPrice > 0 ? { originalPrice } : {}),
    });
  }
  const entries = [...groups.entries()];
  const distinctImages = (values: { image?: string }[]) => new Set(values.map((item) => item.image)).size;
  entries.sort((a, b) => distinctImages(b[1]) - distinctImages(a[1]));
  const [mainName = "", mainValues = []] = entries[0] ?? [];
  const label = (name: string) => !name || /^option$/i.test(name) ? "Opção" : name;
  return {
    variations: mainValues.map((item) => ({
      name: item.name,
      image: item.image || images[0] || "",
      images: item.image ? [item.image, ...images.filter((image) => image !== item.image)] : images,
      ...(item.price ? { price: item.price } : {}),
      ...(item.originalPrice ? { originalPrice: item.originalPrice } : {}),
    })),
    mainOptionLabel: label(mainName),
    optionGroups: entries.slice(1).map(([name, values]) => ({ name: label(name), values: values.map((item) => item.name) })),
  };
}

/** Converts one database row without inheriting another product's reviews or specifications. */
export function toImportedProduct(row: ImportedProductRow, baseProduct: Product): Product {
  const images = imageList(row.images);
  const reviews = list<ImportedReview>(row.reviews).slice(0, 30).flatMap((review) => {
    const text = textValue(review.text, 600);
    const stars = numberValue(review.stars);
    if (!text || stars < 1 || stars > 5) return [];
    const video = imageList([review.video])[0];
    const videoPoster = imageList([review.videoPoster])[0];
    return [{
      name: textValue(review.name, 60) || "Comprador",
      date: textValue(review.date, 80),
      stars,
      text,
      avatar: imageList([review.avatar])[0] ?? "",
      avatarColor: "var(--muted-foreground)",
      photos: imageList(review.photos),
      ...(video ? { video } : {}),
      ...(videoPoster ? { videoPoster } : {}),
    }];
  });
  const rating = Math.min(5, Math.max(1, numberValue(row.rating, 4.8)));
  const description = cleanDescription(row.description)?.split(/\n+/).filter(Boolean) ?? [];
  return {
    ...baseProduct,
    id: row.id,
    title: row.title,
    shortName: row.short_name || row.title.split(" ")[0] || row.title,
    images,
    price: numberValue(row.price),
    originalPrice: numberValue(row.original_price, numberValue(row.price)),
    discountPercent: Math.max(0, Math.round(numberValue(row.discount_percent))),
    rating,
    ratingCount: Math.max(0, Math.round(numberValue(row.rating_count))),
    soldCount: Math.max(0, Math.round(numberValue(row.sold_count))),
    deliveryDate: row.delivery_date || "em até 7 dias úteis",
    shippingFee: numberValue(row.shipping_fee),
    freeShipping: Boolean(row.free_shipping),
    couponText: row.free_shipping ? "Cupom de frete grátis · Sem gasto mínimo" : "Oferta exclusiva",
    bonusText: "",
    sourceUrl: row.source_url || undefined,
    category: row.category || "Geral",
    description: description.length ? description : ["Produto importado, selecionado pela curadoria da loja."],
    specs: list<{ label?: unknown; value?: unknown }>(row.specs).slice(0, 60).flatMap((spec) => {
      const label = textValue(spec.label, 80);
      const value = textValue(spec.value, 300);
      return label && value ? [{ label, value }] : [];
    }),
    differentials: list<unknown>(row.differentials).filter((item): item is string => typeof item === "string" && !!item.trim()).slice(0, 20),
    warranty: list<unknown>(row.warranty).filter((item): item is string => typeof item === "string" && !!item.trim()).slice(0, 20),
    creatorVideos: [],
    offers: [],
    reviews,
    reviewsTotal: Math.max(0, Math.round(numberValue(row.rating_count))),
    reviewsAverage: rating,
    reviewsWithMedia: String(reviews.filter((review) => review.photos.length).length),
    reviewsBreakdown: [],
    reviewsOrigin: reviews.length ? (textValue(list<ImportedReview>(row.reviews)[0]?.source, 160) || "Avaliações de clientes") : undefined,
    reviewsSourceStoreTotal: undefined,
    store: {
      ...baseProduct.store,
      name: row.store_name || baseProduct.store.name,
      storeReviews: "",
      soldCount: "",
      responseRate: "",
      onTimeRate: "",
    },
    moreFromStore: [],
    recommendations: [],
    ...groupVariations(list<ImportedVariation>(row.variations), images),
  };
}

/** Resolves a product/variation id, including text-only option groups. */
export function catalogItemFromProduct(product: Product, id: string) {
  if (id === product.id) return { ...product, image: product.images[0] ?? "" };
  if (!id.startsWith(`${product.id}-`)) return undefined;
  const suffix = id.slice(product.id.length + 1);
  if (!/^\d+$/.test(suffix)) return undefined;
  const code = Number(suffix);
  const groups = product.optionGroups ?? [];
  const factor = groups.length ? 100 ** groups.length : 1;
  const variationIndex = Math.floor(code / factor);
  const variation = product.variations[variationIndex];
  if (!variation) return undefined;
  let extraCode = groups.length ? code % factor : 0;
  const extraLabels: string[] = [];
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    const group = groups[index]!;
    const selected = group.values[extraCode % 100];
    if (!selected) return undefined;
    extraLabels.unshift(selected);
    extraCode = Math.floor(extraCode / 100);
  }
  const extraLabel = extraLabels.filter(Boolean).join(", ");
  return {
    ...product,
    id,
    title: `${product.title} — ${variation.name}${extraLabel ? `, ${extraLabel}` : ""}`,
    price: variation.price ?? product.price,
    originalPrice: variation.originalPrice ?? product.originalPrice,
    image: variation.image || product.images[0] || "",
  };
}

export function registerImportedProducts(items: Product[]) {
  for (const item of items) registry.set(item.id, item);
}

export function registeredImportedProducts() {
  return [...registry.values()];
}

export function getRegisteredCatalogItem(id: string) {
  for (const item of registry.values()) {
    const match = catalogItemFromProduct(item, id);
    if (match) return match;
  }
  return undefined;
}

export async function fetchImportedProduct(id: string, baseProduct: Product) {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data, error } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
  if (error || !data) return null;
  const item = toImportedProduct(data, baseProduct);
  if (typeof window !== "undefined") registerImportedProducts([item]);
  return item;
}

export async function fetchImportedProducts(baseProduct: Product) {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error("Não foi possível carregar os produtos importados.");
  const items = (data ?? []).map((row) => toImportedProduct(row, baseProduct));
  if (typeof window !== "undefined") registerImportedProducts(items);
  return items;
}
