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
  offLabel?: string;
  soldLabel: string;
}

export interface CreatorVideo {
  name: string;
  avatarColor: string;
  thumb: string;
}

export interface Review {
  name: string;
  date: string;
  stars: number;
  text: string;
  avatarColor: string;
  photos: string[];
}

export interface Variation {
  name: string;
  image: string;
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
  variations: Variation[];
  offers: { title: string; description: string; tone: "mint" | "pink" }[];
  creatorVideos: CreatorVideo[];
  reviewsTotal: number;
  reviewsAverage: number;
  reviewsWithMedia: string;
  reviewsBreakdown: { stars: number; count: string }[];
  reviews: Review[];
  store: {
    name: string;
    storeReviews: string;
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
    tag: "-20%",
    offLabel: "22% OFF",
    soldLabel: "5 | 0 vendido(s)",
  },
  {
    id: "kit-controle",
    title: "Kit Controle - Limpador Facial, Gel Creme Hidratante e Protetor Solar FPS 60",
    price: 162.0,
    originalPrice: 180.18,
    image: product2,
    tag: "-20%",
    offLabel: "10% OFF",
    soldLabel: "5 | 0 vendido(s)",
  },
  {
    id: "duo-hidrata",
    title: "Duo Equilíbrio - Hidrata & Controla",
    price: 162.0,
    originalPrice: 180.18,
    image: product3,
    tag: "-20%",
    offLabel: "10% OFF",
    soldLabel: "5 | 0 vendido(s)",
  },
  {
    id: "duo-poros",
    title: "Duo para Poros - Sérum Renovador + Sérum Noturno",
    price: 135.98,
    originalPrice: 168.4,
    image: productMain,
    tag: "-20%",
    offLabel: "19% OFF",
    soldLabel: "5 | 0 vendido(s)",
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
  deliveryDate: "22/09",
  shippingFee: 20.9,
  freeShipping: true,
  variations: [{ name: "Kit Completo Equilíbrio da Pele", image: productMain }],
  offers: [
    {
      title: "Cupom de envio",
      description: "Desconto de R$ 5 no frete em pedidos acima de R$ 109",
      tone: "mint",
    },
    { title: "25% OFF", description: "nos pedidos acima de R$ 80", tone: "pink" },
  ],
  creatorVideos: [
    { name: "Goxtosa Consumista", avatarColor: "oklch(0.7 0.15 350)", thumb: productMain },
    { name: "By.marianam", avatarColor: "oklch(0.7 0.15 200)", thumb: product2 },
    { name: "Wallessa Gabriela", avatarColor: "oklch(0.7 0.15 150)", thumb: product3 },
    { name: "Top Ofertas", avatarColor: "oklch(0.7 0.15 60)", thumb: productMain },
    { name: "Leticia Nunes", avatarColor: "oklch(0.7 0.15 280)", thumb: product2 },
    { name: "Top Ofertas", avatarColor: "oklch(0.7 0.15 30)", thumb: product3 },
    { name: "Goxtosa Consumista", avatarColor: "oklch(0.7 0.15 320)", thumb: productMain },
  ],
  reviewsTotal: 207,
  reviewsAverage: 4.7,
  reviewsWithMedia: "2,5 mil",
  reviewsBreakdown: [
    { stars: 5, count: "12,3 mil" },
    { stars: 4, count: "857" },
  ],
  reviews: [
    {
      name: "B**s",
      date: "2026-07-22 03:04:43",
      stars: 5,
      text: "promoção Maravilhosa, e o kit é perfeito uma semana já mudou minha pele Tipo de pele: Mista, oleosa no nariz e testa",
      avatarColor: "oklch(0.7 0.14 350)",
      photos: [productMain, product2, product3, productMain, product2, product3],
    },
    {
      name: "D**a G**s",
      date: "2026-07-22 03:03:20",
      stars: 5,
      text: "Chegou super rápido, são meus primeiros produtos da marca, só deu pra comprar nessa promoção de 59,90 kkkkkkkkk",
      avatarColor: "oklch(0.7 0.14 300)",
      photos: [product2, product3, productMain, product2],
    },
    {
      name: "n**a d** l**ê",
      date: "2026-07-22 03:02:14",
      stars: 5,
      text: "Eu ainda não usei, mas gostei muito, vieram bem embalados pode. O hidratante veio com a caixinha aberta um pouco amassada mas fora isso adorei",
      avatarColor: "oklch(0.7 0.14 250)",
      photos: [product3, productMain, product2, product3],
    },
    {
      name: "N**a D**e",
      date: "2026-07-22 03:01:33",
      stars: 5,
      text: "Muito bom amei muito! Comprem sem medo, vou comprar de novo",
      avatarColor: "oklch(0.7 0.14 200)",
      photos: [productMain, product2],
    },
    {
      name: "T**a P**s",
      date: "2026-07-22 03:00:45",
      stars: 5,
      text: "Entrega super rápida, amei os produtos, são pequeno mas cabem em qualquer lugar",
      avatarColor: "oklch(0.7 0.14 160)",
      photos: [product2, product3, productMain, product2],
    },
    {
      name: "K**n",
      date: "2026-07-22 02:59:48",
      stars: 5,
      text: "Amei, chegou super rapidinho comprei na promoção, produtos maravilhos bem embalados... 🥰",
      avatarColor: "oklch(0.7 0.14 120)",
      photos: [product3, productMain, product2, product3],
    },
    {
      name: "s**_",
      date: "2026-07-22 02:59:12",
      stars: 5,
      text: "O kit completo venho certinho qualidade maravilhos",
      avatarColor: "oklch(0.7 0.14 80)",
      photos: [productMain, product2],
    },
    {
      name: "A**✨",
      date: "2026-07-22 02:57:30",
      stars: 5,
      text: "Gostei bastante estou fazendo tratamento facial minha pele já deu uma melhorada",
      avatarColor: "oklch(0.7 0.14 40)",
      photos: [product2, product3, productMain, product2, product3],
    },
    {
      name: "is**a",
      date: "2026-07-22 02:55:36",
      stars: 5,
      text: "Vamos ver se vai trazer melhorias para meu rosto, eu espero que sim de verdade. Porque essa marca só ouvi elogios.",
      avatarColor: "oklch(0.7 0.14 20)",
      photos: [product3, productMain, product2],
    },
    {
      name: "e**",
      date: "2026-07-22 02:54:51",
      stars: 5,
      text: "Aí na foto ele está junto com mais algumas coisas q ganhei no dia do meu aniversário, mas muito bons todos os produtos recomendo!",
      avatarColor: "oklch(0.7 0.14 340)",
      photos: [productMain, product2, product3],
    },
    {
      name: "A**e B**a",
      date: "2026-07-22 02:51:27",
      stars: 4,
      text: "Chegou super rápido! Só achei pouca a proteção para os produtos como está na foto. A caixa do hidratante veio danificada, mas tirando isso veio tudo certinho e estou bem feliz com minhas compras e voltarei para comprar mais!!!",
      avatarColor: "oklch(0.7 0.14 290)",
      photos: [product2, product3, productMain],
    },
    {
      name: "ju***a",
      date: "2026-07-22 02:50:31",
      stars: 5,
      text: "Amei, peguei em uma promoção maravilhosa, chegou super rápido ❤️",
      avatarColor: "oklch(0.7 0.14 230)",
      photos: [product3, productMain, product2, product3],
    },
    {
      name: "fe****a",
      date: "2026-07-22 02:49:04",
      stars: 5,
      text: "Tipo de pele: Meu tipo de pele é oleoso. Então, vou começar a testar os produtos e ver como ele se comporta na minha pele. Eu não consegui colocar fotos do meu rosto pra mostrar como está, mas eu volto pra contar! E gente chegou em apenas três dias. Foi muito rápido.. Muito rápido mesmo, vale a pena!!",
      avatarColor: "oklch(0.7 0.14 180)",
      photos: [productMain, product2, product3, productMain, product2],
    },
  ],
  store: {
    name: "Minha Loja Oficial",
    storeReviews: "13,9 mil",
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
