import { referenceProducts } from "./reference-products";
import { frigobarProduct } from "./frigobar";
import { cardioBeamProduct } from "./cardio-beam";
import { catalogItemFromProduct, getRegisteredCatalogItem, registeredImportedProducts } from "@/lib/imported-catalog";
import garantiaEstendidaImg from "@/assets/garantia-estendida-12-meses-selo.webp.asset.json";
import christmasKitImg from "@/assets/arvores-natal/kit-140-enfeites-natal.webp.asset.json";
import arCondicionado9000Img from "@/assets/ar-condicionado-lg/ar-condicionado-lg-01.jpg.asset.json";
import review1Photo1 from "@/assets/cooktop/reviews/review-1-1.webp.asset.json";
import review1Photo2 from "@/assets/cooktop/reviews/review-1-2.webp.asset.json";
import review1Photo3 from "@/assets/cooktop/reviews/review-1-3.webp.asset.json";
import review1Photo4 from "@/assets/cooktop/reviews/review-1-4.webp.asset.json";
import review1Photo5 from "@/assets/cooktop/reviews/review-1-5.webp.asset.json";
import review2Photo1 from "@/assets/cooktop/reviews/review-2-1.webp.asset.json";
import review3Photo1 from "@/assets/cooktop/reviews/review-3-1.webp.asset.json";
import review3Photo2 from "@/assets/cooktop/reviews/review-3-2.webp.asset.json";
import review3Photo3 from "@/assets/cooktop/reviews/review-3-3.webp.asset.json";
import review4Photo1 from "@/assets/cooktop/reviews/review-4-1.webp.asset.json";
import review4Photo2 from "@/assets/cooktop/reviews/review-4-2.webp.asset.json";
import review5Photo1 from "@/assets/cooktop/reviews/review-5-1.webp.asset.json";
import review5Photo2 from "@/assets/cooktop/reviews/review-5-2.webp.asset.json";
import review6Photo1 from "@/assets/cooktop/reviews/review-6-1.webp.asset.json";
import review6Photo2 from "@/assets/cooktop/reviews/review-6-2.webp.asset.json";
import review6Photo3 from "@/assets/cooktop/reviews/review-6-3.webp.asset.json";
import review6Photo4 from "@/assets/cooktop/reviews/review-6-4.webp.asset.json";
import review7Photo1 from "@/assets/cooktop/reviews/review-7-1.webp.asset.json";
import review7Photo2 from "@/assets/cooktop/reviews/review-7-2.webp.asset.json";
import reviewVideo1 from "@/assets/cooktop/reviews/review-video-1.mp4.asset.json";
import reviewVideo1Capa from "@/assets/cooktop/reviews/review-video-1-capa.jpg.asset.json";
import reviewVideo2 from "@/assets/cooktop/reviews/review-video-2.mp4.asset.json";
import reviewVideo2Capa from "@/assets/cooktop/reviews/review-video-2-capa.jpg.asset.json";
import reviewVideo3 from "@/assets/cooktop/reviews/review-video-3.mp4.asset.json";
import reviewVideo3Capa from "@/assets/cooktop/reviews/review-video-3-capa.jpg.asset.json";
import reviewVideo4 from "@/assets/cooktop/reviews/review-video-4.mp4.asset.json";
import reviewVideo4Capa from "@/assets/cooktop/reviews/review-video-4-capa.jpg.asset.json";
import reviewVideo6 from "@/assets/cooktop/reviews/review-video-6.mp4.asset.json";
import reviewVideo6Capa from "@/assets/cooktop/reviews/review-video-6-capa.jpg.asset.json";
import reviewVideo7 from "@/assets/cooktop/reviews/review-video-7.mp4.asset.json";
import reviewVideo7Capa from "@/assets/cooktop/reviews/review-video-7-capa.jpg.asset.json";
import reviewVideo8 from "@/assets/cooktop/reviews/review-video-8.mp4.asset.json";
import reviewVideo8Capa from "@/assets/cooktop/reviews/review-video-8-capa.jpg.asset.json";
import cooktopImage1 from "@/assets/cooktop/shopee/photo-1.webp.asset.json";
import cooktopImage2 from "@/assets/cooktop/shopee/photo-2.webp.asset.json";
import cooktopImage3 from "@/assets/cooktop/shopee/photo-3.webp.asset.json";
import cooktopImage4 from "@/assets/cooktop/shopee/photo-4.webp.asset.json";
import cooktopImage5 from "@/assets/cooktop/shopee/photo-5.webp.asset.json";
import cooktopImage6 from "@/assets/cooktop/shopee/photo-6.webp.asset.json";
import cooktopVideo from "@/assets/cooktop/shopee/product-video-fast.mp4.asset.json";
import cooktopVideoWebm from "@/assets/cooktop/shopee/product-video.webm.asset.json";
import cooktopVideoCover from "@/assets/cooktop/shopee/video-cover.jpg.asset.json";
import criador1Video from "@/assets/creators/cooktop/criador-1.mp4.asset.json";
import criador1Capa from "@/assets/creators/cooktop/criador-1-capa.jpg.asset.json";
import criador2Video from "@/assets/creators/cooktop/criador-2.mp4.asset.json";
import criador2Capa from "@/assets/creators/cooktop/criador-2-capa.jpg.asset.json";
import criador3Video from "@/assets/creators/cooktop/criador-3.mp4.asset.json";
import criador3Capa from "@/assets/creators/cooktop/criador-3-capa.jpg.asset.json";
import criador4Video from "@/assets/creators/cooktop/criador-4.mp4.asset.json";
import criador4Capa from "@/assets/creators/cooktop/criador-4-capa.jpg.asset.json";

export interface StoreProduct {
  id: string; title: string; price: number; originalPrice: number; image: string; tag?: string; offLabel?: string; soldLabel: string;
}
export interface CreatorVideo { name: string; video: string; videoMp4: string; avatar: string; thumb: string; embedUrl?: string; source?: "manufacturer" | "product"; }
export interface Review { name: string; date: string; stars: number; text: string; avatar: string; avatarColor: string; photos: string[]; video?: string; videoPoster?: string; likes?: string; attributes?: string[]; sellerReply?: string; }
/** `group` junta variações em uma primeira escolha (ex.: tamanho do kit); o nome começa com "<group>: ". */
export interface Variation { name: string; image: string; images: string[]; price?: number; originalPrice?: number; group?: string; /** Cor de cada unidade do kit, quando o cliente escolhe a cor unidade por unidade. */ units?: string[]; }
export interface Product {
  category?: string;
  /** Nome da unidade nos kits com cor por unidade (ex.: "Projetor"). */
  unitLabel?: string;
  /** Nome curto do produto, usado em listas do painel e no histórico de e-mails. */
  shortName?: string;
  sourceUrl?: string | undefined;
  reviewsOrigin?: string | undefined;
  reviewsSourceStoreTotal?: number | undefined;
  id: string; title: string; images: string[]; discountPercent: number; price: number; originalPrice: number; couponText: string; bonusText: string; rating: number; ratingCount: number; soldCount: number; deliveryDate: string; shippingFee: number; freeShipping: boolean; variations: Variation[]; offers: { title: string; description: string; tone: "mint" | "pink" }[]; creatorVideos: CreatorVideo[]; reviewsTotal: number; reviewsAverage: number; reviewsWithMedia: string; reviewsBreakdown: { stars: number; count: string }[]; reviews: Review[]; store: { name: string; storeReviews: string; soldCount: string; responseRate: string; onTimeRate: string; avatarColor: string; logo?: string; }; moreFromStore: StoreProduct[]; description: string[]; descriptionImages?: string[]; specs: { label: string; value: string }[]; differentials: string[]; warranty: string[]; recommendations: StoreProduct[]; mainOptionLabel?: string; variationGroupLabel?: string; optionGroups?: { name: string; values: string[] }[];
}
export interface OrderBump { id: string; productId: string; title: string; price: number; originalPrice: number; image: string; kind?: "warranty"; onlyForProductId?: string; }
export interface ComboOption { id: string; title: string; subtitle: string; price: number; originalPrice: number; image: string; }
export const currency = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export interface ShippingOption { id: string; titulo: string; preco: number; dias: number; }
/** Opções de frete oficiais — o servidor recalcula o valor a partir daqui. */
export const shippingOptions: ShippingOption[] = [
  { id: "2", titulo: "Correio", preco: 0, dias: 7 },
  { id: "1", titulo: "Sedex-Express", preco: 9.57, dias: 4 },
  { id: "0", titulo: "JadLog", preco: 16.92, dias: 2 },
];

const cooktopImages = [cooktopImage1.url, cooktopImage2.url, cooktopImage3.url, cooktopImage4.url, cooktopImage5.url, cooktopImage6.url];

/** Mídias enviadas da referência Shopee; especificações complementadas pelo fabricante.
 * Preço provisório de referência; o lojista ainda não definiu outro preço.
 */
export const product: Product = {
  id: "cooktop-itatiaia-essencial-5-bocas-preto-bivolt",
  title: "Cooktop Itatiaia Essencial 5 Bocas Preto — Bivolt 127V/220V com Acendimento Superautomático",
  shortName: "Cooktop Itatiaia",
  images: cooktopImages,
  discountPercent: 74,
  price: 84.9,
  originalPrice: 329,
  couponText: "Cupom de frete grátis · Sem gasto mínimo",
  bonusText: "Cozinha prática com Itatiaia",
  rating: 5, ratingCount: 8, soldCount: 0,
  deliveryDate: "em até 7 dias úteis", shippingFee: 6.9, freeShipping: true,
  variations: [{ name: "Preto · Bivolt 127V/220V", image: cooktopImage1.url, images: cooktopImages }],
  offers: [{ title: "Cupom de frete grátis", description: "Sem gasto mínimo", tone: "mint" }],
  creatorVideos: [
    { name: "Clarinha Indica", video: criador1Video.url, videoMp4: criador1Video.url, avatar: criador1Capa.url, thumb: criador1Capa.url, source: "product" },
    { name: "Achadinhos do TikTok", video: criador2Video.url, videoMp4: criador2Video.url, avatar: criador2Capa.url, thumb: criador2Capa.url, source: "product" },
    { name: "Achadinhos do Momento", video: criador3Video.url, videoMp4: criador3Video.url, avatar: criador3Capa.url, thumb: criador3Capa.url, source: "product" },
    { name: "Cozinha da Gabi", video: criador4Video.url, videoMp4: criador4Video.url, avatar: criador4Capa.url, thumb: criador4Capa.url, source: "product" },
    { name: "Cooktop Itatiaia Essencial — Detalhes do produto", video: cooktopVideoWebm.url, videoMp4: cooktopVideo.url, avatar: cooktopImage1.url, thumb: cooktopVideoCover.url, source: "manufacturer" },
  ],
  reviewsTotal: 8, reviewsAverage: 5, reviewsWithMedia: "8", reviewsBreakdown: [],
  reviewsSourceStoreTotal: 23000,
  reviews: [
    {
      name: "c*****y", date: "2026-01-09 09:30", stars: 5, likes: "1,1mil",
      text: "O fogão é lindo, veio muito bem embalado funciona perfeitamente, perfeito perfeito quem comprar não irá se arrepender pois estou apaixonada nele",
      avatar: "", avatarColor: "var(--muted-foreground)", photos: [review1Photo1.url, review1Photo2.url, review1Photo3.url, review1Photo4.url, review1Photo5.url], video: reviewVideo1.url, videoPoster: reviewVideo1Capa.url,
    },
    {
      name: "chrisdepaula", date: "2026-04-02 15:14", stars: 5, likes: "382",
      text: "O fogão é muito bonito, as chamas são potentes, estou satisfeita, vem bem embalado, sem defeito",
      avatar: "", avatarColor: "var(--muted-foreground)", photos: [review2Photo1.url], video: reviewVideo2.url, videoPoster: reviewVideo2Capa.url,
    },
    {
      name: "glaucianiriam", date: "2026-02-16 11:40", stars: 5, likes: "346",
      text: "Chegou antes do prazo. Bem embalado. Do tamanho do fogão Brastemp que eu tinha, encaixou certinho na pedra. As chamas funcionando muito bem. Recomendo.",
      avatar: "", avatarColor: "var(--muted-foreground)", photos: [review3Photo1.url, review3Photo2.url, review3Photo3.url], video: reviewVideo3.url, videoPoster: reviewVideo3Capa.url,
    },
    {
      name: "2020gabilobo", date: "2025-08-26 11:07", stars: 5, likes: "705",
      text: "Gente e lindo e grande amei minha compra super recomendo agora só tenho que comprar umas panelas novas kkkkkk pra usar nele na minha casa nova 😍🙏 Veio muito bem embalado entrega ótimo Vendedor ótimo!",
      avatar: "", avatarColor: "var(--muted-foreground)", photos: [review4Photo1.url, review4Photo2.url], video: reviewVideo4.url, videoPoster: reviewVideo4Capa.url,
    },
    {
      name: "elisangeladejesusreinald", date: "2026-01-10 08:05", stars: 5, likes: "255",
      text: "Chegou bem rápido, cinco dias após a compra. O cooktop é lindo. Estou muito satisfeita com a compra. Grata ao vendedor e ao entregador.",
      avatar: "", avatarColor: "var(--muted-foreground)", photos: [review5Photo1.url, review5Photo2.url],
    },
    {
      name: "paula291094", date: "2026-02-28 09:25", stars: 5, likes: "480",
      text: "Estou usando a uma semana, as chamas são bem fortes, tem duas bocas maiores e três menores, ele é quase todo preto, e não tem tanta parte de inox, o que facilita a limpeza, super combinou na minha cozinha e foi o melhor custo benefício da shopee !!",
      avatar: "", avatarColor: "var(--muted-foreground)", photos: [review6Photo1.url, review6Photo2.url], video: reviewVideo6.url, videoPoster: reviewVideo6Capa.url,
    },
    {
      name: "gabriellabaltzidis", date: "2025-11-30 12:40", stars: 5, likes: "265",
      attributes: ["Potência: chamas altas", "Resistência: resistente e fácil de limpar"],
      text: "Amei minha compra, achei super lindo",
      sellerReply: "Agradecemos pela preferência, sua avaliação é muito valiosa para nós ! Permanecemos à disposição para qualquer necessidade. Sua satisfação é muito importante para nossa loja.",
      avatar: "", avatarColor: "var(--muted-foreground)", photos: [review7Photo1.url, review7Photo2.url], video: reviewVideo7.url, videoPoster: reviewVideo7Capa.url,
    },
    {
      name: "giselleminervino", date: "2026-02-28 12:54", stars: 5, likes: "53",
      attributes: ["Potência: alta", "Limpeza: fácil"],
      text: "Chegou tudo certinho, fogão muito bonito e potente. Entrega rápida",
      avatar: "", avatarColor: "var(--muted-foreground)", photos: [review6Photo4.url, review6Photo3.url], video: reviewVideo8.url, videoPoster: reviewVideo8Capa.url,
    },
  ],
  store: { name: "Lar Achadinhos", storeReviews: "", soldCount: "", responseRate: "", onTimeRate: "", avatarColor: "oklch(0.588 0.233 12.18)" },
  moreFromStore: [],
  description: [
    "INOVAÇÃO E ESTILO COM APROVEITAMENTO DE ESPAÇO! Com design moderno e versatilidade, o Cooktop Essencial é uma tendência para a decoração da sua cozinha e vai bem em qualquer espaço. Além de ser sinônimo de beleza, também é resistente e fácil de limpar.",
    "POTÊNCIA E PRATICIDADE — Serigrafia que sinaliza maior potência dos queimadores. Queimadores de alumínio que agilizam o cozimento.",
    "SEGURANÇA E CONFORTO — Grades individuais e esmaltadas proporcionam segurança e estabilidade para suas panelas, além de facilidade de limpeza.",
    "ACENDIMENTO FÁCIL, RÁPIDO E SEGURO — Acendimento superautomático para mais praticidade no dia a dia.",
    "FACILIDADE NA LIMPEZA — Manípulos removíveis com sinalização de posição. Mesa de vidro temperado com bordas infinitas, proporcionando melhor limpeza e aumentando o espaço útil do seu fogão.",
    "O cooktop utiliza gás GLP (botijão) para o preparo dos alimentos. Para utilizar gás GN (encanado), é necessário realizar a conversão junto ao fabricante. A alimentação elétrica bivolt (127V/220V) é utilizada no acendimento.",
    "A mesa mede 73 × 45 cm. O recorte indicado para instalação na bancada é de 63 × 35 cm, com raio de 5 mm nos cantos. Consulte o manual e respeite as distâncias de segurança antes de instalar.",
    "Os objetos que ambientam as imagens não acompanham o produto. As cores podem sofrer alterações dependendo do monitor. Siga as orientações do manual para instalação e montagem. Para limpeza, use pano levemente umedecido com sabão neutro."
  ],
  specs: [
    { label: "Marca", value: "Itatiaia" }, { label: "Linha", value: "Essencial" },
    { label: "Código do fabricante", value: "3700000193" },
    { label: "Bocas", value: "5" }, { label: "Cor", value: "Preto" },
    { label: "Acendimento", value: "Superautomático" },
    { label: "Alimentação do acendimento", value: "Bivolt · 127V/220V" },
    { label: "Tipo de gás", value: "GLP (botijão); GN exige conversão junto ao fabricante" },
    { label: "Mesa", value: "Vidro temperado" },
    { label: "Grades", value: "Individuais e esmaltadas" },
    { label: "Dimensões (A × L × P)", value: "16 × 73 × 45 cm" },
    { label: "Recorte da bancada (L × P)", value: "63 × 35 cm · raio de 5 mm" },
    { label: "Peso", value: "9,52 kg" },
    { label: "Manual de instalação", value: "Incluso" },
    { label: "Condição", value: "Novo, na caixa" },
    { label: "Garantia do fabricante", value: "1 ano" }
  ],
  differentials: ["5 bocas para preparar diferentes receitas", "Mesa de vidro temperado com bordas infinitas", "Grades individuais e esmaltadas", "Acendimento superautomático", "Manípulos removíveis", "Queimadores de alumínio"],
  warranty: ["Garantia do fabricante de 1 ano", "Instalação conforme o manual que acompanha o produto", "Devolução gratuita em até 30 dias", "Compra protegida"],
  recommendations: []
};

// Produtos com mais pedidos pagos depois da esteira; preço e imagem vêm do catálogo.
const bestSellingBumpProducts = ["ref-20450", "ref-20452", "ref-20449"];
export const orderBumps: OrderBump[] = [
  {
    id: "order-bump-garantia-estendida-12-meses",
    productId: "garantia-estendida-12-meses",
    title: "Garantia estendida de 12 meses",
    price: 12.9,
    originalPrice: 12.9,
    image: garantiaEstendidaImg.url,
    kind: "warranty",
  },
  ...bestSellingBumpProducts.slice(0, 1).flatMap((productId) => {
    const item = referenceProducts.find((product) => product.id === productId);
    const image = item?.variations[0]?.image ?? item?.images[0];
    if (!item || !image) return [];
    return [{
      id: `order-bump-${productId}`,
      productId,
      title: item.shortName ?? item.title,
      price: item.price,
      originalPrice: item.originalPrice,
      image,
    }];
  }),
  // Ar-condicionado 9000 BTUs: o produto mora no banco, então o bump repete preço e arte
  // para o pagamento fechar mesmo se o catálogo importado ainda não tiver carregado.
  {
    id: "order-bump-ref-20456",
    productId: "ref-20456",
    title: "Ar Condicionado Split LG Inverter 9000 BTUs",
    price: 97.9,
    originalPrice: 1590,
    image: arCondicionado9000Img.url,
  },
  ...bestSellingBumpProducts.slice(1).flatMap((productId) => {
    const item = referenceProducts.find((product) => product.id === productId);
    const image = item?.variations[0]?.image ?? item?.images[0];
    if (!item || !image) return [];
    return [{
      id: `order-bump-${productId}`,
      productId,
      title: item.shortName ?? item.title,
      price: item.price,
      originalPrice: item.originalPrice,
      image,
    }];
  }),
  {
    id: "order-bump-kit-140-enfeites-natal",
    productId: "kit-140-enfeites-natal",
    title: "Kit 140 Enfeites Pendentes Árvore Natal Bolinha Pisca Oferta",
    price: 29.9,
    originalPrice: 29.9,
    image: christmasKitImg.url,
    onlyForProductId: "ref-20457",
  },
];

/** Oculta o bump quando o mesmo produto já é o item principal do checkout. */
export function orderBumpsForItems(items: readonly { id: string }[]) {
  const bumpIds = new Set(orderBumps.map((offer) => offer.id));
  const mainProductIds = new Set(items.filter((item) => !bumpIds.has(item.id)).flatMap((item) => [item.id, item.id.replace(/-\d+$/, "")]));
  if (mainProductIds.has("ref-20457")) return orderBumps.filter((offer) => offer.onlyForProductId === "ref-20457");
  return orderBumps.filter((offer) => !offer.onlyForProductId && !mainProductIds.has(offer.productId));
}

export const combos: ComboOption[] = [];

/** Public storefront follows the reference; legacy cooktop links remain purchasable. */
export const products: Product[] = [...referenceProducts, frigobarProduct, cardioBeamProduct];
export const getProduct = (id?: string): Product | undefined =>
  id ? [...products, product].find((item) => item.id === id) : product;

/** Suggestions share the live storefront catalog, never legacy or unrelated offers. */
export function getStoreSuggestions(currentId: string) {
  const catalog = [...products, ...registeredImportedProducts().filter((imported) => !products.some((item) => item.id === imported.id))];
  const recommendations: StoreProduct[] = catalog.map((item) => ({
    id: item.id,
    title: item.title,
    price: item.price,
    originalPrice: item.originalPrice,
    image: item.images[0] ?? "",
    ...(item.discountPercent > 0 ? { tag: `${item.discountPercent}% OFF`, offLabel: `${item.discountPercent}% OFF` } : {}),
    soldLabel: item.soldCount > 0 ? `${item.rating.toFixed(1)} | ${item.soldCount} vendidos` : "",
  }));
  return { recommendations };
}

export function getCatalogItem(id: string) {
  for (const item of [...products, product]) {
    const match = catalogItemFromProduct(item, id);
    if (match) return match;
  }
  return getRegisteredCatalogItem(id) ?? orderBumps.find((item) => item.id === id) ?? upsellOffers.find((item) => item.id === id);
}

/** Ofertas pós-compra com preço próprio; o pagamento valida por este preço. */
export const UPSELL_BIKE_ID = "upsell-bicicleta-spinning";
export const UPSELL_OFFER_ID = "upsell-partybox-stage-320";
export const DOWNSELL_JBL_ID = "downsell-jbl-charge-6";
export const DOWNSELL_BIKE_ID = "downsell-bicicleta-spinning";
export const DOWNSELL_BOX_ID = "downsell-partybox-stage-320";
export const DOWNSELL_JBL_FINAL_ID = "downsell-jbl-charge-6-final";
function offer(id: string, baseId: string, price: number): OrderBump[] {
  const base = referenceProducts.find((item) => item.id === baseId);
  if (!base) return [];
  return [{ id, productId: baseId, title: base.title, price, originalPrice: base.originalPrice, image: base.variations[0]?.image ?? base.images[0] ?? "" }];
}
export const upsellOffers: OrderBump[] = [
  ...offer(UPSELL_BIKE_ID, "ref-20450", 79.9),
  ...offer(DOWNSELL_BIKE_ID, "ref-20450", 59.9),
  ...offer(UPSELL_OFFER_ID, "ref-20454", 69.9),
  ...offer(DOWNSELL_BOX_ID, "ref-20454", 49.9),
  ...offer(DOWNSELL_JBL_ID, "ref-20453", 47.2),
  ...offer(DOWNSELL_JBL_FINAL_ID, "ref-20453", 29.9),
];
export function getUpsellOffer(id: string = UPSELL_OFFER_ID) {
  return upsellOffers.find((item) => item.id === id);
}
