import type { Product } from "./products";
import frigobar1 from "@/assets/products/frigobar/frigobar-1.webp.asset.json";
import frigobar2 from "@/assets/products/frigobar/frigobar-2.webp.asset.json";
import frigobar3 from "@/assets/products/frigobar/frigobar-3.webp.asset.json";
import frigobar4 from "@/assets/products/frigobar/frigobar-4.webp.asset.json";
import frigobar5 from "@/assets/products/frigobar/frigobar-5.webp.asset.json";
import frigobar6 from "@/assets/products/frigobar/frigobar-6.webp.asset.json";
import frigobar7 from "@/assets/products/frigobar/frigobar-7.webp.asset.json";
import corBranco from "@/assets/products/frigobar/cor-branco.webp.asset.json";
import descBanner1 from "@/assets/products/frigobar/desc-banner-1.webp.asset.json";
import descBanner2 from "@/assets/products/frigobar/desc-banner-2.webp.asset.json";
import descBanner3 from "@/assets/products/frigobar/desc-banner-3.webp.asset.json";
import avatar01 from "@/assets/products/frigobar/review-avatar-01.webp.asset.json";
import avatar03 from "@/assets/products/frigobar/review-avatar-03.webp.asset.json";
import avatar05 from "@/assets/products/frigobar/review-avatar-05.webp.asset.json";
import avatar06 from "@/assets/products/frigobar/review-avatar-06.webp.asset.json";
import avatar08 from "@/assets/products/frigobar/review-avatar-08.webp.asset.json";
import avatar09 from "@/assets/products/frigobar/review-avatar-09.webp.asset.json";
import avatar10 from "@/assets/products/frigobar/review-avatar-10.webp.asset.json";
import avatar12 from "@/assets/products/frigobar/review-avatar-12.webp.asset.json";
import avatar13 from "@/assets/products/frigobar/review-avatar-13.webp.asset.json";
import avatar15 from "@/assets/products/frigobar/review-avatar-15.webp.asset.json";
import avatarM01 from "@/assets/products/frigobar/review-avatar-m01.webp.asset.json";
import avatarM02 from "@/assets/products/frigobar/review-avatar-m02.webp.asset.json";
import avatarM03 from "@/assets/products/frigobar/review-avatar-m03.webp.asset.json";
import avatarM04 from "@/assets/products/frigobar/review-avatar-m04.webp.asset.json";
import avatarM05 from "@/assets/products/frigobar/review-avatar-m05.webp.asset.json";
import review18 from "@/assets/products/frigobar/frigobar-review-18.webp.asset.json";
import review16 from "@/assets/products/frigobar/frigobar-review-16.webp.asset.json";
import review12 from "@/assets/products/frigobar/frigobar-review-12.webp.asset.json";
import review19 from "@/assets/products/frigobar/frigobar-review-19.webp.asset.json";
import review08 from "@/assets/products/frigobar/frigobar-review-08.webp.asset.json";
import review20 from "@/assets/products/frigobar/frigobar-review-20.webp.asset.json";
import review07 from "@/assets/products/frigobar/frigobar-review-07.webp.asset.json";
import review10 from "@/assets/products/frigobar/frigobar-review-10.webp.asset.json";
import review17 from "@/assets/products/frigobar/frigobar-review-17.webp.asset.json";
import review09 from "@/assets/products/frigobar/frigobar-review-09.webp.asset.json";
import review14 from "@/assets/products/frigobar/frigobar-review-14.webp.asset.json";
import review03 from "@/assets/products/frigobar/frigobar-review-03.webp.asset.json";
import review02 from "@/assets/products/frigobar/frigobar-review-02.webp.asset.json";
import review13 from "@/assets/products/frigobar/frigobar-review-13.webp.asset.json";
import review05 from "@/assets/products/frigobar/frigobar-review-05.webp.asset.json";
import review11 from "@/assets/products/frigobar/frigobar-review-11.webp.asset.json";

export const FRIGOBAR_PRODUCT_ID = "ref-frigobar-mondial-73l";

const blackImages = [frigobar1.url, frigobar2.url, frigobar3.url, frigobar4.url, frigobar5.url, frigobar6.url, frigobar7.url];

export const frigobarProduct: Product = {
  id: FRIGOBAR_PRODUCT_ID,
  title: "Mondial Frigobar 73 Litros FGB-01 Porta Reversível com 7 Níveis de Temperatura",
  shortName: "Frigobar Mondial 73L",
  images: blackImages,
  price: 99.9,
  originalPrice: 1399,
  discountPercent: 93,
  couponText: "Cupom de frete grátis · Sem gasto mínimo",
  bonusText: "Oferta relâmpago",
  rating: 4.9,
  ratingCount: 15,
  soldCount: 128400,
  deliveryDate: "em até 7 dias úteis",
  shippingFee: 0,
  freeShipping: true,
  variations: [
    { name: "Preto", image: frigobar1.url, images: blackImages },
    { name: "Branco", image: corBranco.url, images: [corBranco.url] },
  ],
  mainOptionLabel: "Cor",
  optionGroups: [{ name: "Voltagem", values: ["110V", "220V"] }],
  offers: [{ title: "Cupom de frete grátis", description: "Sem gasto mínimo", tone: "mint" }],
  creatorVideos: [],
  reviewsTotal: 14900,
  reviewsAverage: 4.9,
  reviewsWithMedia: "15",
  reviewsBreakdown: [],
  reviewsOrigin: "Avaliações publicadas na loja de referência",
  reviews: [
    {
      name: "Isabela N.",
      date: "Há 2 horas atrás",
      stars: 5,
      text: "Comprei para minha sala e ficou maravilhoso! Eu e minha esposa assistimos filme e agora deixamos os docinhos e as bebidas geladinhas do lado, sem precisar levantar. Gela muito rápido.",
      avatar: avatar01.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review18.url],
    },
    {
      name: "Gabriel P.",
      date: "Há 5 horas atrás",
      stars: 5,
      text: "Chegou super bem embalado e sem nenhum amassado. Instalei no quarto, é silencioso demais, nem escuto durante a noite. Melhor compra do ano.",
      avatar: avatarM01.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review16.url, review12.url],
    },
    {
      name: "Fernanda M.",
      date: "Há 1 dia atrás",
      stars: 5,
      text: "Coloquei no meu escritório e resolveu minha vida. Água gelada, iogurte e frutas sempre à mão. O consumo de energia é bem baixo.",
      avatar: avatar03.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review19.url],
    },
    {
      name: "Henrique T.",
      date: "Há 2 dias atrás",
      stars: 5,
      text: "Perfeito para quem mora em apartamento pequeno. Ocupa pouquíssimo espaço e cabe bastante coisa dentro. As prateleiras de vidro são firmes.",
      avatar: avatarM02.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review08.url],
    },
    {
      name: "Patrícia L.",
      date: "Há 3 dias atrás",
      stars: 5,
      text: "Simplesmente amei o frigobar! Gela rápido, é silencioso e ficou perfeito no cantinho da sala. Chegou antes do prazo e muito bem embalado.",
      avatar: avatar05.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review20.url],
    },
    {
      name: "Ana Clara D.",
      date: "Há 4 dias atrás",
      stars: 5,
      text: "Excelente! Gela muito bem no nível 4 e ainda tem o congeladorzinho que faz gelo rapidinho. Recomendo de olhos fechados.",
      avatar: avatar06.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review07.url],
    },
    {
      name: "Rodrigo M.",
      date: "Há 3 semanas atrás",
      stars: 5,
      text: "Amei! Deixei no quarto do meu filho com sucos e frutas. Ele adorou a independência e eu adorei a economia de idas à cozinha.",
      avatar: avatarM03.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review10.url],
    },
    {
      name: "Amanda K.",
      date: "Há 2 meses atrás",
      stars: 5,
      text: "Ficou lindo na varanda gourmet. Gela cerveja no ponto e ainda sobra espaço para os petiscos.",
      avatar: avatar08.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review17.url],
    },
    {
      name: "Carolina V.",
      date: "Há 3 meses atrás",
      stars: 5,
      text: "Muito bom mesmo. Compacto por fora e bem espaçoso por dento, coloquei bebidas, ovos, frios e ainda ficou lugar.",
      avatar: avatar09.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review09.url],
    },
    {
      name: "Daniela A.",
      date: "Há 4 meses atrás",
      stars: 5,
      text: "Estou usando há duas semanas e superou minhas expectativas. Silencioso, gela rápido e o design é discreto.",
      avatar: avatar10.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review14.url],
    },
    {
      name: "Everton S.",
      date: "Há 5 meses atrás",
      stars: 5,
      text: "Ótimo para quarto de aluguel. Leve, fácil de posicionar e os pés reguláveis deixaram ele bem firme no piso.",
      avatar: avatarM04.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review03.url],
    },
    {
      name: "Sandra O.",
      date: "Há 6 meses atrás",
      stars: 5,
      text: "Melhor compra para o home office. Não preciso mais parar o trabalho para descer, já tenho tudo geladinho aqui.",
      avatar: avatar12.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review02.url],
    },
    {
      name: "Viviane H.",
      date: "Há 7 meses atrás",
      stars: 5,
      text: "Chegou tudo perfeito e bem embalado. Já está no cantinho do café com leites e água. Recomendo muito a loja.",
      avatar: avatar13.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review13.url],
    },
    {
      name: "Marcelo A.",
      date: "Há 8 meses atrás",
      stars: 5,
      text: "Gela igual geladeira grande! Coloquei no nível 5 e a área extra fria congela por completo. Estou impressionada.",
      avatar: avatarM05.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review05.url],
    },
    {
      name: "Michele R.",
      date: "Há 9 meses atrás",
      stars: 5,
      text: "Produto de qualidade, entrega rápida e preço incrível. Já quero comprar o segundo para o quarto de hóspedes.",
      avatar: avatar15.url,
      avatarColor: "var(--muted-foreground)",
      photos: [review11.url],
    },
  ],
  store: {
    name: "Lar Achadinhos",
    storeReviews: "",
    soldCount: "",
    responseRate: "",
    onTimeRate: "",
    avatarColor: "var(--brand)",
  },
  moreFromStore: [],
  description: [
    "O Frigobar Mondial 73L FGB-01-W80 é uma ótima solução para quem deseja manter snacks, bebidas e frutas sempre fresquinhos em recepção de escritórios, consultórios ou em varandas. Sua porta reversível, ajustável para abrir à direita ou à esquerda, possibilita que o frigobar se encaixe em diferentes espaços.",
    "O interior do frigobar foi projetado para aproveitar cada centímetro de forma eficiente. A prateleira de vidro temperado, além de oferecer estabilidade e ser fácil de limpar, é ideal para organizar muito bem todos os itens e, para uma organização eficiente, o modelo inclui também uma prateleira aramada. O compartimento interno da porta acomoda 4 latas e garrafas de até 2 litros, enquanto a área extra fria gela bebidas rapidamente, trazendo mais praticidade ao seu dia a dia.",
    "O FGB-01-W80 conta ainda com 7 níveis de controle de temperatura, permitindo o ajuste ideal para todos os tipos de alimentos e bebidas, e pés niveladores ajustáveis para manter a estabilidade do frigobar em qualquer superfície, mesmo em pisos irregulares.",
    "Além disso, o frigobar Mondial utiliza o gás ecológico R600A, que contribui para a preservação do meio ambiente sem prejudicar a camada de ozônio.",
  ],
  descriptionImages: [descBanner1.url, descBanner2.url, descBanner3.url],
  specs: [
    { label: "Modelo", value: "FGB-01-B80 / FGB-01-W80" },
    { label: "Capacidade", value: "73 litros" },
    { label: "Cores", value: "Preto / Branco" },
    { label: "Voltagem", value: "110V / 127V / 220V" },
    { label: "Refrigerante", value: "Gás ecológico R600A" },
    { label: "Porta", value: "Reversível com puxador embutido" },
    { label: "Controle de temperatura", value: "7 níveis" },
    { label: "Prateleiras", value: "Vidro temperado e aramada" },
    { label: "Pés", value: "Niveladores ajustáveis" },
    { label: "Garantia", value: "1 ano + 10 anos no compressor" },
  ],
  differentials: [
    "Capacidade de 73 litros para bebidas, frutas e snacks",
    "Área extra fria para gelar bebidas rapidamente",
    "7 níveis de controle de temperatura",
    "Prateleira de vidro temperado e prateleira aramada",
    "Compartimento da porta para 4 latas e garrafas de até 2 litros",
    "Porta reversível com puxador embutido",
    "Pés niveladores ajustáveis",
    "Gás ecológico R600A, que não agride a camada de ozônio",
  ],
  warranty: [
    "Garantia de 12 meses para os componentes",
    "Garantia de 10 anos no compressor a partir da emissão da nota fiscal",
    "Devolução gratuita em até 30 dias",
    "Compra protegida",
  ],
  category: "Eletrodomésticos",
  recommendations: [],
};
