import cooktopImage1 from "@/assets/cooktop/shopee/photo-1.webp.asset.json";
import cooktopImage2 from "@/assets/cooktop/shopee/photo-2.webp.asset.json";
import cooktopImage3 from "@/assets/cooktop/shopee/photo-3.webp.asset.json";
import cooktopImage4 from "@/assets/cooktop/shopee/photo-4.webp.asset.json";
import cooktopImage5 from "@/assets/cooktop/shopee/photo-5.webp.asset.json";
import cooktopImage6 from "@/assets/cooktop/shopee/photo-6.webp.asset.json";
import cooktopVideo from "@/assets/cooktop/shopee/product-video-fast.mp4.asset.json";
import cooktopVideoWebm from "@/assets/cooktop/shopee/product-video.webm.asset.json";
import cooktopVideoCover from "@/assets/cooktop/shopee/video-cover.jpg.asset.json";

export interface StoreProduct {
  id: string; title: string; price: number; originalPrice: number; image: string; tag?: string; offLabel?: string; soldLabel: string;
}
export interface CreatorVideo { name: string; video: string; videoMp4: string; avatar: string; thumb: string; embedUrl?: string; source?: "manufacturer" | "product"; }
export interface Review { name: string; date: string; stars: number; text: string; avatar: string; avatarColor: string; photos: string[]; }
export interface Variation { name: string; image: string; images: string[]; }
export interface Product {
  id: string; title: string; images: string[]; discountPercent: number; price: number; originalPrice: number; couponText: string; bonusText: string; rating: number; ratingCount: number; soldCount: number; deliveryDate: string; shippingFee: number; freeShipping: boolean; variations: Variation[]; offers: { title: string; description: string; tone: "mint" | "pink" }[]; creatorVideos: CreatorVideo[]; reviewsTotal: number; reviewsAverage: number; reviewsWithMedia: string; reviewsBreakdown: { stars: number; count: string }[]; reviews: Review[]; store: { name: string; storeReviews: string; soldCount: string; responseRate: string; onTimeRate: string; avatarColor: string; logo?: string; }; moreFromStore: StoreProduct[]; description: string[]; specs: { label: string; value: string }[]; differentials: string[]; warranty: string[]; recommendations: StoreProduct[];
}
export interface OrderBump { id: string; title: string; price: number; originalPrice: number; image: string; }
export interface ComboOption { id: string; title: string; subtitle: string; price: number; originalPrice: number; image: string; }
export const currency = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export interface ShippingOption { id: string; titulo: string; preco: number; dias: number; }
/** Opções de frete oficiais — o servidor recalcula o valor a partir daqui. */
export const shippingOptions: ShippingOption[] = [
  { id: "0", titulo: "JadLog", preco: 25.5, dias: 2 },
  { id: "1", titulo: "Sedex-Express", preco: 17.5, dias: 4 },
  { id: "2", titulo: "Correio", preco: 0, dias: 7 },
];

const cooktopImages = [cooktopImage1.url, cooktopImage2.url, cooktopImage3.url, cooktopImage4.url, cooktopImage5.url, cooktopImage6.url];

/** Mídias enviadas da referência Shopee; especificações complementadas pelo fabricante.
 * Preço provisório de referência; o lojista ainda não definiu outro preço.
 */
export const product: Product = {
  id: "cooktop-itatiaia-essencial-5-bocas-preto-bivolt",
  title: "Cooktop Itatiaia Essencial 5 Bocas Preto — Bivolt 127V/220V com Acendimento Superautomático",
  images: cooktopImages,
  discountPercent: 21,
  price: 479.99,
  originalPrice: 606.31,
  couponText: "Cupom de frete grátis · Sem gasto mínimo",
  bonusText: "Cozinha prática com Itatiaia",
  rating: 0, ratingCount: 0, soldCount: 0,
  deliveryDate: "em até 7 dias úteis", shippingFee: 6.9, freeShipping: true,
  variations: [{ name: "Preto · Bivolt 127V/220V", image: cooktopImage1.url, images: cooktopImages }],
  offers: [{ title: "Cupom de frete grátis", description: "Sem gasto mínimo", tone: "mint" }],
  creatorVideos: [{ name: "Cooktop Itatiaia Essencial — Detalhes do produto", video: cooktopVideoWebm.url, videoMp4: cooktopVideo.url, avatar: cooktopImage1.url, thumb: cooktopVideoCover.url, source: "product" }],
  reviewsTotal: 0, reviewsAverage: 0, reviewsWithMedia: "0", reviewsBreakdown: [], reviews: [],
  store: { name: "Mania De Enxoval", storeReviews: "", soldCount: "", responseRate: "", onTimeRate: "", avatarColor: "oklch(0.588 0.233 12.18)" },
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

// Sem extras ou combos até existir uma oferta específica para o cooktop.
export const orderBumps: OrderBump[] = [];
export const combos: ComboOption[] = [];
