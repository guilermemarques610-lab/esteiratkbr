import productMain from "@/assets/product-main.jpg";
import product2 from "@/assets/product-2.jpg";
import product3 from "@/assets/product-3.jpg";

export interface StoreProduct {
  id: string;
  title: string;
  price: number;
  originalPrice: number;
  image: string;
  tag?: string;
  soldLabel: string;
}

export interface CreatorVideo {
  name: string;
  avatarColor: string;
}

export interface Product {
  id: string;
  title: string;
  images: string[];
  discountPercent: number;
  price: number;
  originalPrice: number;
  couponText: string;
  bonusText: string;
  rating: number;
  ratingCount: number;
  soldCount: number;
  deliveryDate: string;
  shippingFee: number;
  freeShipping: boolean;
  offers: { title: string; description: string }[];
  creatorVideos: CreatorVideo[];
  reviewsTotal: number;
  reviewsWithMedia: string;
  reviewsBreakdown: { stars: number; count: string }[];
  store: {
    name: string;
    soldCount: string;
    responseRate: string;
    onTimeRate: string;
    avatarColor: string;
  };
  moreFromStore: StoreProduct[];
  description: string[];
  specs: { label: string; value: string }[];
  differentials: string[];
  warranty: string[];
  recommendations: StoreProduct[];
}

export const currency = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const related: StoreProduct[] = [
  {
    id: "rotina-pele-oleosa",
    title:
      "Kit Rotina Pele Equilibrada - Gel de Limpeza, Tônico, Gel Creme Hidratante e Protetor Solar FPS 60",
    price: 228.0,
    originalPrice: 292.81,
    image: productMain,
    tag: "-22%",
    soldLabel: "★5 | 0 vendido(s)",
  },
  {
    id: "kit-controle",
    title: "Kit Controle - Limpador Facial, Gel Creme Hidratante e Protetor Solar FPS 60",
    price: 162.0,
    originalPrice: 180.18,
    image: product2,
    tag: "-10%",
    soldLabel: "★5 | 0 vendido(s)",
  },
  {
    id: "duo-hidrata",
    title: "Duo Equilíbrio - Hidrata & Controla",
    price: 162.0,
    originalPrice: 180.18,
    image: product3,
    tag: "-10%",
    soldLabel: "★5 | 0 vendido(s)",
  },
  {
    id: "duo-poros",
    title: "Duo para Poros - Sérum Renovador + Sérum Noturno",
    price: 135.98,
    originalPrice: 168.4,
    image: productMain,
    tag: "-19%",
    soldLabel: "★5 | 0 vendido(s)",
  },
];

export const product: Product = {
  id: "kit-completo",
  title:
    "Kit Completo Equilíbrio da Pele - Limpador Facial + Sérum Renovador + Sérum Noturno + Creme Calmante + Protetor Solar",
  images: [productMain, product2, product3, productMain, product2],
  discountPercent: 70,
  price: 64.9,
  originalPrice: 371.63,
  couponText: "Desconto de 25%, máximo de R$ 15",
  bonusText: "Economize 8% com bônus",
  rating: 5.0,
  ratingCount: 13,
  soldCount: 3141,
  deliveryDate: "22 de set.",
  shippingFee: 20.9,
  freeShipping: true,
  offers: [
    { title: "Cupom de envio", description: "Desconto de R$ 5 no frete em pedidos acima de R$ 109" },
    { title: "25% OFF", description: "nos pedidos acima de R$ 80" },
  ],
  creatorVideos: [
    { name: "Mariana Beauty", avatarColor: "oklch(0.7 0.15 350)" },
    { name: "By.juliana", avatarColor: "oklch(0.7 0.15 200)" },
    { name: "Gabriela S.", avatarColor: "oklch(0.7 0.15 150)" },
    { name: "Top Ofertas", avatarColor: "oklch(0.7 0.15 60)" },
    { name: "Leticia Nunes", avatarColor: "oklch(0.7 0.15 280)" },
  ],
  reviewsTotal: 207,
  reviewsWithMedia: "2,5 mil",
  reviewsBreakdown: [
    { stars: 5, count: "12,3 mil" },
    { stars: 4, count: "857" },
  ],
  store: {
    name: "Minha Loja Oficial",
    soldCount: "15705",
    responseRate: "94%",
    onTimeRate: "95%",
    avatarColor: "oklch(0.588 0.233 12.18)",
  },
  moreFromStore: related,
  description: [
    "O combo completo para peles oleosas ou mistas conta com 5 fórmulas inteligentes que agem em sinergia para reduzir a formação de cravos e espinhas, melhorar a aparência dos poros e controlar a oleosidade.",
    "Limpeza da pele: O Gel de limpeza deve ser usado na rotina diurna e noturna. Aplique 1 pump sobre a pele úmida e massageie até obter uma espuma leve, enxaguando em seguida.",
    "Tonificação: O Sérum Renovador pode ser usado de dia e à noite. Logo após a limpeza, aplique de 5 a 10 gotas do produto sobre a pele do rosto, pescoço e/ou colo, se desejar. Espalhe com as mãos.",
    "Hidratação: O Creme Calmante pode ser usado na rotina diurna e noturna. Aplique sobre a pele seca sempre que desejar, espalhando até a absorção completa.",
    "Proteção: O Protetor Solar é de uso diurno. Agite o produto e aplique abundantemente antes da exposição ao sol sobre a pele seca. Reaplique após sudorese intensa, nadar ou banhar-se.",
    "Tratamento profundo: O Sérum Noturno é de uso noturno. Aplique sobre a pele seca e preferencialmente hidratada, evitando a região dos olhos. No início do uso, recomenda-se usar em noites alternadas.",
  ],
  specs: [
    { label: "Tipo de pele", value: "Oleosa e mista" },
    { label: "Conteúdo", value: "5 itens" },
    { label: "Validade", value: "24 meses" },
    { label: "Registro", value: "Produto regularizado" },
  ],
  differentials: [
    "Fórmulas dermatologicamente testadas",
    "Sem fragrância agressiva",
    "Não comedogênico",
  ],
  warranty: ["Garantia de satisfação", "Devolução gratuita em 30 dias"],
  recommendations: related,
};
