import { products as catalogProducts, type Product } from "@/data/products";
import logoAsset from "@/assets/lar-achadinhos-logo-v2.png.asset.json";
import bannerAsset from "@/assets/cartinha.png";

export interface EditorBanner { id: string; title: string; imageUrl: string; link: string }
export interface EditorCoupon { id: string; title: string; description: string; value: string }
export interface EditorVariation { name: string; image: string; images: string[]; price?: number; originalPrice?: number }
export interface EditorSpec { label: string; value: string }

export interface StoreEditorProduct {
  id: string;
  title: string;
  images: string[];
  description: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  tags: string[];
  category: string;
  features: string[];
  specs: EditorSpec[];
  rating: number;
  reviewsTotal: number;
  reviewHighlights: string[];
  visible: boolean;
  purchaseReady: boolean;
  isDraft: boolean;
  variations: EditorVariation[];
  recommendations: string[];
}

export interface StoreContent {
  schemaVersion: 1;
  store: {
    name: string;
    logoUrl: string;
    coverUrl: string;
    topNotice: string;
    institutionalText: string;
    primaryColor: string;
    promoText: string;
    headerLabel: string;
    navigation: string[];
    banners: EditorBanner[];
    coupons: EditorCoupon[];
  };
  products: StoreEditorProduct[];
  productPage: {
    accentColor: string;
    buyButtonText: string;
    cartButtonText: string;
    showReviews: boolean;
    showRecommendations: boolean;
    layout: "gallery-first" | "details-first";
  };
  cart: {
    title: string;
    freeShippingText: string;
    emptyText: string;
    emptyButtonText: string;
    checkoutButtonText: string;
    couponLabel: string;
    subtotalLabel: string;
    accentColor: string;
    showSummary: boolean;
    itemLayout: "comfortable" | "compact";
  };
  checkout: {
    logoUrl: string;
    title: string;
    subtitle: string;
    bannerUrl: string;
    accentColor: string;
    buttonText: string;
    summaryTitle: string;
    helpText: string;
    addressStyle: "card" | "flat";
    paymentTitle: string;
    showProductImage: boolean;
    layout: "summary-first" | "address-first";
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;
const number = (value: unknown, fallback: number) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
const bool = (value: unknown, fallback: boolean) => typeof value === "boolean" ? value : fallback;
const strings = (value: unknown, fallback: string[] = []) => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [...fallback];
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

function fromCatalog(product: Product): StoreEditorProduct {
  return {
    id: product.id,
    title: product.title,
    images: [...product.images],
    description: product.description.join("\n\n"),
    price: product.price,
    originalPrice: product.originalPrice,
    discountPercent: product.discountPercent,
    tags: [product.couponText, product.bonusText].filter(Boolean),
    category: product.category ?? "Outros",
    features: [...product.differentials],
    specs: product.specs.map((spec) => ({ ...spec })),
    rating: product.rating,
    reviewsTotal: product.reviewsTotal,
    reviewHighlights: product.reviews.map((review) => review.text),
    visible: true,
    purchaseReady: true,
    isDraft: false,
    variations: product.variations.map((variation) => ({ name: variation.name, image: variation.image, images: [...variation.images], ...(variation.price ? { price: variation.price } : {}), ...(variation.originalPrice ? { originalPrice: variation.originalPrice } : {}) })),
    recommendations: product.recommendations.map((item) => item.id),
  };
}

export function createDefaultStoreContent(): StoreContent {
  const first = catalogProducts[0];
  return {
    schemaVersion: 1,
    store: {
      name: first?.store.name ?? "Lar Achadinhos",
      logoUrl: logoAsset.url,
      coverUrl: first?.images[0] ?? "",
      topNotice: "Devoluções gratuitas · Frete grátis",
      institutionalText: "Encontre seus próximos achadinhos",
      primaryColor: "#ee4d2d",
      promoText: "Aproveite as ofertas da loja.",
      headerLabel: "Loja oficial",
      navigation: ["Página inicial", "Produtos", "Categorias"],
      banners: [{ id: "principal", title: "Ofertas da loja", imageUrl: bannerAsset, link: "" }],
      coupons: [
        { id: "envio", title: "Cupom de envio", description: "Em pedidos acima de R$ 59", value: "Frete grátis" },
        { id: "desconto", title: "Desconto de R$ 5", description: "Nos pedidos acima de R$ 80", value: "R$ 5" },
      ],
    },
    products: catalogProducts.map(fromCatalog),
    productPage: {
      accentColor: "#ee4d2d",
      buyButtonText: "Comprar agora",
      cartButtonText: "Adicionar ao carrinho",
      showReviews: true,
      showRecommendations: true,
      layout: "gallery-first",
    },
    cart: {
      title: "Carrinho",
      freeShippingText: "Frete grátis em todos os produtos",
      emptyText: "Seu carrinho está vazio",
      emptyButtonText: "Ver produtos",
      checkoutButtonText: "Finalizar compra",
      couponLabel: "Cupom de desconto",
      subtotalLabel: "Subtotal",
      accentColor: "#ee4d2d",
      showSummary: true,
      itemLayout: "comfortable",
    },
    checkout: {
      logoUrl: logoAsset.url,
      title: "Resumo do pedido",
      subtitle: "Confira seus dados antes de pagar",
      bannerUrl: "",
      accentColor: "#ee4d2d",
      buttonText: "Gerar código Pix",
      summaryTitle: "Resumo do carrinho",
      helpText: "O pagamento é processado com segurança via Pix.",
      addressStyle: "card",
      paymentTitle: "Método de pagamento",
      showProductImage: true,
      layout: "address-first",
    },
  };
}

function normalizeProduct(value: unknown, base?: StoreEditorProduct): StoreEditorProduct {
  const input = (isRecord(value) ? value : {}) as any;
  const fallback = base ?? {
    id: text(input.id, `draft-${Date.now()}`), title: "Novo produto", images: [], description: "", price: 0,
    originalPrice: 0, discountPercent: 0, tags: [], category: "Outros", features: [], specs: [], rating: 5,
    reviewsTotal: 0, reviewHighlights: [], visible: false, purchaseReady: false, isDraft: true, variations: [], recommendations: [],
  };
  const originalPrice = Math.max(0, money(number(input.originalPrice, fallback.originalPrice)));
  const price = Math.max(0, money(number(input.price, fallback.price)));
  const variations = Array.isArray(input.variations) ? input.variations.flatMap((item: any) => {
    if (!isRecord(item)) return [];
    const price = number(item["price"], 0);
    const originalPrice = number(item["originalPrice"], 0);
    return [{
      name: text(item["name"], "Variação"),
      image: text(item["image"]),
      images: strings(item["images"]),
      ...(price > 0 ? { price: money(price) } : {}),
      ...(originalPrice > 0 ? { originalPrice: money(originalPrice) } : {}),
    }];
  }) : fallback.variations.map((item) => ({ ...item, images: [...item.images] }));
  return {
    id: fallback.id,
    title: text(input.title, fallback.title),
    images: strings(input.images, fallback.images),
    description: text(input.description, fallback.description),
    price,
    originalPrice,
    discountPercent: Math.round(clamp(number(input.discountPercent, fallback.discountPercent), 0, 99)),
    tags: strings(input.tags, fallback.tags),
    category: text(input.category, fallback.category),
    features: strings(input.features, fallback.features),
    specs: Array.isArray(input.specs) ? input.specs.flatMap((item: any) => isRecord(item) ? [{ label: text(item["label"]), value: text(item["value"]) }] : []) : fallback.specs.map((item) => ({ ...item })),
    rating: clamp(number(input.rating, fallback.rating), 0, 5),
    reviewsTotal: Math.max(0, Math.round(number(input.reviewsTotal, fallback.reviewsTotal))),
    reviewHighlights: strings(input.reviewHighlights, fallback.reviewHighlights),
    visible: bool(input.visible, fallback.visible),
    purchaseReady: fallback.isDraft ? false : true,
    isDraft: fallback.isDraft,
    variations,
    recommendations: strings(input.recommendations, fallback.recommendations),
  };
}

/** Completa rascunhos antigos com os dados reais do catálogo, sem apagar edições salvas. */
export function normalizeStoreContent(value: unknown): StoreContent {
  const defaults = createDefaultStoreContent();
  if (!isRecord(value)) return defaults;
  const legacy = value as any;
  const store = (isRecord(value["store"]) ? value["store"] : {}) as any;
  const productPage = (isRecord(value["productPage"]) ? value["productPage"] : {}) as any;
  const cart = (isRecord(value["cart"]) ? value["cart"] : {}) as any;
  const checkout = (isRecord(value["checkout"]) ? value["checkout"] : {}) as any;
  const storedProducts: any[] = Array.isArray(value["products"]) ? value["products"] : [];
  const used = new Set<string>();
  const products = defaults.products.map((base) => {
    const index = storedProducts.findIndex((item, i) => !used.has(String(i)) && isRecord(item) && item["id"] === base.id);
    if (index < 0) return base;
    used.add(String(index));
    return normalizeProduct(storedProducts[index], base);
  });
  storedProducts.forEach((item, index) => {
    if (used.has(String(index)) || !isRecord(item) || !text(item["id"]).startsWith("draft-")) return;
    products.push(normalizeProduct(item));
  });
  const banners = Array.isArray(store.banners) ? store.banners.flatMap((item: any, index: number) => isRecord(item) ? [{
    id: text(item["id"], `banner-${index}`), title: text(item["title"]), imageUrl: text(item["imageUrl"]), link: text(item["link"]),
  }] : []) : defaults.store.banners;
  const coupons = Array.isArray(store.coupons) ? store.coupons.flatMap((item: any, index: number) => isRecord(item) ? [{
    id: text(item["id"], `coupon-${index}`), title: text(item["title"]), description: text(item["description"]), value: text(item["value"]),
  }] : []) : defaults.store.coupons;
  return {
    schemaVersion: 1,
    store: {
      name: text(store.name, text(legacy.storeName, defaults.store.name)),
      logoUrl: text(store.logoUrl, defaults.store.logoUrl),
      coverUrl: text(store.coverUrl, defaults.store.coverUrl),
      topNotice: text(store.topNotice, text(legacy.topNotice, defaults.store.topNotice)),
      institutionalText: text(store.institutionalText, defaults.store.institutionalText),
      primaryColor: text(store.primaryColor, defaults.store.primaryColor),
      promoText: text(store.promoText, defaults.store.promoText),
      headerLabel: text(store.headerLabel, defaults.store.headerLabel),
      navigation: strings(store.navigation, defaults.store.navigation).slice(0, 3),
      banners,
      coupons,
    },
    products,
    productPage: {
      accentColor: text(productPage.accentColor, defaults.productPage.accentColor),
      buyButtonText: text(productPage.buyButtonText, defaults.productPage.buyButtonText),
      cartButtonText: text(productPage.cartButtonText, defaults.productPage.cartButtonText),
      showReviews: bool(productPage.showReviews, defaults.productPage.showReviews),
      showRecommendations: bool(productPage.showRecommendations, defaults.productPage.showRecommendations),
      layout: productPage.layout === "details-first" ? "details-first" : "gallery-first",
    },
    cart: {
      title: text(cart.title, defaults.cart.title),
      freeShippingText: text(cart.freeShippingText, defaults.cart.freeShippingText),
      emptyText: text(cart.emptyText, defaults.cart.emptyText),
      emptyButtonText: text(cart.emptyButtonText, defaults.cart.emptyButtonText),
      checkoutButtonText: text(cart.checkoutButtonText, defaults.cart.checkoutButtonText),
      couponLabel: text(cart.couponLabel, defaults.cart.couponLabel),
      subtotalLabel: text(cart.subtotalLabel, defaults.cart.subtotalLabel),
      accentColor: text(cart.accentColor, defaults.cart.accentColor),
      showSummary: bool(cart.showSummary, defaults.cart.showSummary),
      itemLayout: cart.itemLayout === "compact" ? "compact" : "comfortable",
    },
    checkout: {
      logoUrl: text(checkout.logoUrl, defaults.checkout.logoUrl),
      title: text(checkout.title, defaults.checkout.title),
      subtitle: text(checkout.subtitle, defaults.checkout.subtitle),
      bannerUrl: text(checkout.bannerUrl, defaults.checkout.bannerUrl),
      accentColor: text(checkout.accentColor, defaults.checkout.accentColor),
      buttonText: text(checkout.buttonText, defaults.checkout.buttonText),
      summaryTitle: text(checkout.summaryTitle, defaults.checkout.summaryTitle),
      helpText: text(checkout.helpText, defaults.checkout.helpText),
      addressStyle: checkout.addressStyle === "flat" ? "flat" : "card",
      paymentTitle: text(checkout.paymentTitle, defaults.checkout.paymentTitle),
      showProductImage: bool(checkout.showProductImage, defaults.checkout.showProductImage),
      layout: checkout.layout === "summary-first" ? "summary-first" : "address-first",
    },
  };
}

export function updateEditorProduct(content: StoreContent, id: string, patch: Partial<StoreEditorProduct>): StoreContent {
  return {
    ...content,
    products: content.products.map((product) => {
      if (product.id !== id) return product;
      const next = { ...product, ...patch, id: product.id, purchaseReady: product.purchaseReady, isDraft: product.isDraft };
      if (patch.price !== undefined || patch.originalPrice !== undefined) {
        next.discountPercent = next.originalPrice > 0 ? Math.round(clamp((1 - next.price / next.originalPrice) * 100, 0, 99)) : 0;
      } else if (patch.discountPercent !== undefined && next.originalPrice > 0) {
        next.price = money(next.originalPrice * (1 - next.discountPercent / 100));
      }
      return next;
    }),
  };
}

export function createDraftProduct(order: number): StoreEditorProduct {
  return {
    id: `draft-${Date.now()}-${order}`, title: "Novo produto", images: [], description: "", price: 0, originalPrice: 0,
    discountPercent: 0, tags: [], category: "Outros", features: [], specs: [], rating: 5, reviewsTotal: 0,
    reviewHighlights: [], visible: false, purchaseReady: false, isDraft: true, variations: [], recommendations: [],
  };
}

export function duplicateEditorProduct(product: StoreEditorProduct, order: number): StoreEditorProduct {
  return { ...product, id: `draft-copy-${Date.now()}-${order}`, title: `${product.title} (cópia)`, visible: false,
    purchaseReady: false, isDraft: true, images: [...product.images], tags: [...product.tags], features: [...product.features],
    specs: product.specs.map((item) => ({ ...item })), variations: product.variations.map((item) => ({ ...item, images: [...item.images] })) };
}

export function moveEditorProduct(content: StoreContent, id: string, direction: -1 | 1): StoreContent {
  const products = [...content.products];
  const index = products.findIndex((item) => item.id === id);
  const destination = index + direction;
  if (index < 0 || destination < 0 || destination >= products.length) return content;
  const current = products[index]!;
  products[index] = products[destination]!;
  products[destination] = current;
  return { ...content, products };
}

export interface DemoCartItem { productId: string; quantity: number }
export type DemoCartAction =
  | { type: "add"; productId: string }
  | { type: "quantity"; productId: string; quantity: number }
  | { type: "remove"; productId: string }
  | { type: "clear" };

export function demoCartReducer(items: DemoCartItem[], action: DemoCartAction): DemoCartItem[] {
  if (action.type === "clear") return [];
  if (action.type === "remove") return items.filter((item) => item.productId !== action.productId);
  if (action.type === "add") {
    const existing = items.find((item) => item.productId === action.productId);
    if (existing) return items.map((item) => item.productId === action.productId ? { ...item, quantity: Math.min(99, item.quantity + 1) } : item);
    return [...items, { productId: action.productId, quantity: 1 }];
  }
  if (action.quantity <= 0) return items.filter((item) => item.productId !== action.productId);
  return items.map((item) => item.productId === action.productId ? { ...item, quantity: Math.min(99, Math.max(1, Math.round(action.quantity))) } : item);
}

/** Preço comercial e IDs continuam sendo os do checkout; o rascunho pode ser salvo, mas não publicado fora dessa trava. */
export function getPublicationIssues(content: StoreContent): string[] {
  const issues: string[] = [];
  if (!content.store.name.trim()) issues.push("Informe o nome da loja antes de publicar.");
  const ids = new Set<string>();
  for (const product of content.products) {
    if (ids.has(product.id)) issues.push(`O produto ${product.id} está duplicado.`);
    ids.add(product.id);
    if (product.isDraft && product.visible && !product.purchaseReady) issues.push(`${product.title}: configure a compra antes de exibir e publicar.`);
    const canonical = catalogProducts.find((item) => item.id === product.id);
    if (canonical && product.visible && (product.price !== canonical.price || product.originalPrice !== canonical.originalPrice)) {
      issues.push(`${product.title}: o preço exibido precisa ser igual ao preço comercial do checkout (${canonical.price.toFixed(2)} / ${canonical.originalPrice.toFixed(2)}).`);
    }
  }
  return issues;
}
