import type { Product, Variation } from "./products";
import galeria1 from "@/assets/products/cardio-beam/cardio-beam-galeria-01.jpg.asset.json";
import galeria2 from "@/assets/products/cardio-beam/cardio-beam-galeria-02.jpg.asset.json";
import corPretoVerde from "@/assets/products/cardio-beam/cardio-beam-cor-preto-verde.jpg.asset.json";
import corBrancoAzul from "@/assets/products/cardio-beam/cardio-beam-cor-branco-azul.jpg.asset.json";
import corBrancoLaranja from "@/assets/products/cardio-beam/cardio-beam-cor-branco-laranja.jpg.asset.json";
import descTreino from "@/assets/products/cardio-beam/cardio-beam-descricao-treino.jpg.asset.json";
import descCaixa from "@/assets/products/cardio-beam/cardio-beam-descricao-caixa.jpg.asset.json";
import descPiso from "@/assets/products/cardio-beam/cardio-beam-descricao-piso.jpg.asset.json";
import descInstalacao from "@/assets/products/cardio-beam/cardio-beam-descricao-instalacao.jpg.asset.json";
import videoCorrida from "@/assets/products/cardio-beam/cardio-beam-video-corrida.mp4.asset.json";
import videoCorridaCapa from "@/assets/products/cardio-beam/cardio-beam-video-corrida-capa.jpg.asset.json";
import videoObstaculos from "@/assets/products/cardio-beam/cardio-beam-video-obstaculos.mp4.asset.json";
import videoObstaculosCapa from "@/assets/products/cardio-beam/cardio-beam-video-obstaculos-capa.jpg.asset.json";

export const CARDIO_BEAM_PRODUCT_ID = "ref-grixay-cardio-beam";

/** Preços por kit definidos pelo lojista. */
export const cardioBeamPackPrices = { 1: 78.9, 2: 89, 3: 115 } as const;
/** Preço "de" informado pelo lojista para uma unidade; os kits usam esse valor por projetor. */
export const cardioBeamUnitOriginalPrice = 259.9;
const originalOf = (size: number) => Math.round(cardioBeamUnitOriginalPrice * size * 100) / 100;

const colors = {
  verde: { name: "Preto e verde neon", image: corPretoVerde.url },
  azul: { name: "Branco e azul-claro", image: corBrancoAzul.url },
  laranja: { name: "Branco e laranja", image: corBrancoLaranja.url },
} as const;
type ColorKey = keyof typeof colors;

const gallery = [galeria1.url, galeria2.url, corPretoVerde.url, corBrancoAzul.url, corBrancoLaranja.url];
const packLabel = (size: number) => (size === 1 ? "1 projetor" : `${size} projetores`);

/** Mesma ordem das 19 variantes da página original. */
const combos: ColorKey[][] = [
  ["verde"], ["azul"], ["laranja"],
  ["verde", "verde"], ["azul", "azul"], ["laranja", "laranja"],
  ["verde", "azul"], ["verde", "laranja"], ["azul", "laranja"],
  ["verde", "verde", "verde"], ["azul", "azul", "azul"], ["laranja", "laranja", "laranja"],
  ["verde", "verde", "azul"], ["verde", "verde", "laranja"], ["verde", "azul", "azul"],
  ["verde", "azul", "laranja"], ["verde", "laranja", "laranja"], ["azul", "azul", "laranja"], ["azul", "laranja", "laranja"],
];

function comboName(combo: ColorKey[]) {
  const counts = new Map<ColorKey, number>();
  for (const key of combo) counts.set(key, (counts.get(key) ?? 0) + 1);
  // Kit de uma cor só diz quantas unidades são, para o pedido não parecer de uma unidade.
  if (counts.size === 1) return combo.length > 1 ? `${combo.length} × ${colors[combo[0]!].name}` : colors[combo[0]!].name;
  return [...counts.entries()].map(([key, count]) => (count > 1 ? `${count} × ${colors[key].name}` : colors[key].name)).join(" + ");
}

const variations: Variation[] = combos.map((combo) => {
  const group = packLabel(combo.length);
  const images = [...new Set(combo.map((key) => colors[key].image))];
  return {
    name: `${group}: ${comboName(combo)}`,
    group,
    units: combo.map((key) => colors[key].name),
    image: images[0]!,
    images: [...images, ...gallery.filter((image) => !images.includes(image))],
    price: cardioBeamPackPrices[combo.length as 1 | 2 | 3],
    originalPrice: originalOf(combo.length),
  };
});

const image = (alt: string, url: string) => `![${alt}](${url})`;

export const cardioBeamProduct: Product = {
  id: CARDIO_BEAM_PRODUCT_ID,
  // Curto de propósito: o título do pedido corta em 120 caracteres e precisa caber kit e cores.
  title: "grixay Cardio Beam Projetor de Piso",
  shortName: "Projetor Cardio Beam",
  images: gallery,
  price: cardioBeamPackPrices[1],
  originalPrice: originalOf(1),
  discountPercent: Math.round((1 - cardioBeamPackPrices[1] / originalOf(1)) * 100),
  couponText: "Cupom de frete grátis · Sem gasto mínimo",
  bonusText: "",
  rating: 0,
  ratingCount: 0,
  soldCount: 0,
  deliveryDate: "em até 7 dias úteis",
  shippingFee: 0,
  freeShipping: true,
  variations,
  variationGroupLabel: "Kit",
  unitLabel: "Projetor",
  mainOptionLabel: "Cores",
  offers: [{ title: "Cupom de frete grátis", description: "Sem gasto mínimo", tone: "mint" }],
  creatorVideos: [
    { name: "Pista de corrida projetada no piso da sala", video: "", videoMp4: videoCorrida.url, avatar: corPretoVerde.url, thumb: videoCorridaCapa.url, source: "manufacturer" },
    { name: "Pista de obstáculos em ação", video: "", videoMp4: videoObstaculos.url, avatar: corPretoVerde.url, thumb: videoObstaculosCapa.url, source: "manufacturer" },
  ],
  // A página original não tem avaliações: nenhuma nota, depoimento ou contagem foi criada.
  reviewsTotal: 0,
  reviewsAverage: 0,
  reviewsWithMedia: "0",
  reviewsBreakdown: [],
  reviews: [],
  store: { name: "Lar Achadinhos", storeReviews: "", soldCount: "", responseRate: "", onTimeRate: "", avatarColor: "oklch(0.588 0.233 12.18)" },
  moreFromStore: [],
  description: [
    "## Mova-se · Jogue · Repita",
    "## Transforme o seu piso em uma pista de obstáculos",
    "Quatro jogos de piso integrados para pausas ativas e brincadeiras dentro de casa. É só ligar na tomada e se mexer.",
    "Siga a pista projetada, desvie dos obstáculos e encontre o ritmo que combina com você.",
    "• Quatro jogos integrados",
    "• Não precisa de aplicativo",
    "## Formas de jogar em casa",
    "## Cardio em casa",
    "Monte no seu espaço de treino para dar à sessão de cardio de sempre algo novo para acompanhar.",
    image("Projetor preto e verde com alça de transporte e controles frontais, em um espaço de treino em casa", descTreino.url),
    "## Desafios em família",
    "Tire da caixa, libere um espaço e revezem as partidas no ritmo que funciona para cada pessoa.",
    image("Projetor preto e verde ao lado da caixa aberta", descCaixa.url),
    "## Brincadeira na sala",
    "Transforme um trecho livre do piso em uma pista projetada, com obstáculos para contornar ou saltar.",
    image("Pista colorida de obstáculos projetada no piso da sala", descPiso.url),
    "## Mais do que um treino comum",
    "## Quatro modos de jogo",
    "Use os sinais projetados para correr, pular, agachar e desviar.",
    "## Ligue e jogue",
    "Coloque o projetor em uma superfície estável e ligue.",
    "## Sem celular e sem aplicativo",
    "Os jogos rodam no próprio projetor: escolha o jogo pelos controles e deixe o celular de lado.",
    "## Revezem em casa",
    "Faça uma rodada rápida sozinho ou desafie alguém a seguir a pista.",
    "## Instalação em três passos",
    "Libere uma faixa do piso e comece a se mexer.",
    "• 1. Coloque o projetor em uma superfície estável e nivelada.",
    "• 2. Conecte o cabo de energia incluso e aponte para um trecho livre do piso.",
    "• 3. Escolha um jogo e deixe o ambiente claro o bastante para enxergar o piso e os objetos ao redor.",
    image("Pessoa ligando o projetor preto e verde na tomada", descInstalacao.url),
    "## Como funciona a projeção",
    "Os obstáculos projetados dão uma referência visual para cada passo e cada salto. Funciona em pisos rígidos e em carpete; uma superfície lisa e clara e uma iluminação mais suave ajudam a imagem a se destacar.",
    "## O que vem na caixa",
    "Cada unidade acompanha um cabo de energia AC, um controle remoto e um guia rápido.",
    "## Perguntas frequentes",
    "## Preciso de celular ou aplicativo?",
    "Não. Os jogos rodam no próprio projetor.",
    "## Como ele é alimentado?",
    "Ele é ligado na tomada com o cabo AC que acompanha o produto. Fale com o atendimento se precisar confirmar o tipo de plugue.",
    "## De quanto espaço ele precisa?",
    "Libere espaço suficiente no piso para seguir a pista projetada sem esbarrar nos móveis. O fabricante não informa um comprimento mínimo exato.",
    "## Funciona em carpete?",
    "Sim, ele projeta em pisos rígidos e em carpete. Uma superfície lisa e clara e uma iluminação mais suave ajudam a imagem a se destacar.",
    "## Iniciantes podem usar?",
    "Escolha uma área livre e um ritmo confortável. Siga as instruções de idade e de supervisão do produto.",
    "## Quais são as dimensões do produto?",
    "O fabricante não divulga as medidas, o peso e as dimensões da embalagem na página do produto; fale com o atendimento para confirmar.",
  ],
  specs: [
    { label: "Marca", value: "grixay" },
    { label: "Modelo", value: "Cardio Beam" },
    { label: "Tipo", value: "Projetor de piso interativo" },
    { label: "Modos de jogo", value: "4 (correr, pular, agachar e desviar)" },
    { label: "Cores", value: "Preto e verde neon / Branco e azul-claro / Branco e laranja" },
    { label: "Kits", value: "1, 2 ou 3 projetores" },
    { label: "Alimentação", value: "Tomada, com cabo AC incluso" },
    { label: "Aplicativo", value: "Não é necessário" },
    { label: "Controles", value: "Botões frontais e controle remoto" },
    { label: "Transporte", value: "Alça superior" },
    { label: "Superfícies", value: "Pisos rígidos e carpete" },
    { label: "Conteúdo da embalagem (por unidade)", value: "Projetor, cabo de energia AC, controle remoto e guia rápido" },
  ],
  differentials: [
    "Quatro modos de jogo: correr, pular, agachar e desviar",
    "Ligue na tomada e jogue",
    "Sem celular e sem aplicativo",
    "Para jogar sozinho ou revezar em família",
    "Alça de transporte e controles frontais",
  ],
  warranty: [],
  category: "Esporte e lazer",
  recommendations: [],
};
