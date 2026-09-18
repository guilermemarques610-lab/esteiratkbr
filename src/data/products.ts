import creatorVideo1 from "@/assets/creators/criador-7565266918433770770.mp4.asset.json";
import creatorVideoWebm1 from "@/assets/creators/criador-7565266918433770770.webm.asset.json";
import creatorThumb1 from "@/assets/creators/criador-7565266918433770770-capa.jpg.asset.json";
import creatorVideo2 from "@/assets/creators/criador-7574538148374383892.mp4.asset.json";
import creatorVideoWebm2 from "@/assets/creators/criador-7574538148374383892.webm.asset.json";
import creatorThumb2 from "@/assets/creators/criador-7574538148374383892-capa.jpg.asset.json";
import creatorVideo3 from "@/assets/creators/criador-7605245847395126536.mp4.asset.json";
import creatorVideoWebm3 from "@/assets/creators/criador-7605245847395126536.webm.asset.json";
import creatorThumb3 from "@/assets/creators/criador-7605245847395126536-capa.jpg.asset.json";
import creatorVideo4 from "@/assets/creators/criador-7675390263799434514.mp4.asset.json";
import creatorVideoWebm4 from "@/assets/creators/criador-7675390263799434514.webm.asset.json";
import creatorThumb4 from "@/assets/creators/criador-7675390263799434514-capa.jpg.asset.json";
import creatorVideo5 from "@/assets/creators/criador-7679057289717845268.mp4.asset.json";
import creatorVideoWebm5 from "@/assets/creators/criador-7679057289717845268.webm.asset.json";
import creatorThumb5 from "@/assets/creators/criador-7679057289717845268-capa.jpg.asset.json";

export interface StoreProduct {
  id: string; title: string; price: number; originalPrice: number; image: string; tag?: string; offLabel?: string; soldLabel: string;
}
export interface CreatorVideo { name: string; video: string; videoMp4: string; avatar: string; thumb: string; }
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

export const product: Product = {
  "id": "jogo-toalhas-karsten-lumina-4-pecas",
  "title": "Jogo De Toalhas Banhão Gigante 4 Peças 100% Algodão Fio Penteado 500g/m² Karsten Lumina",
  "images": [
    "/__l5e/assets-v1/9b7c335f-88fc-4494-aa28-9776dfe5bcd4/toalhas-01.webp",
    "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
    "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
    "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
    "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
    "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
  ],
  "discountPercent": 80,
  "price": 39.9,
  "originalPrice": 199.9,
  "couponText": "Cupom de frete grátis · Sem gasto mínimo",
  "bonusText": "Até 85% OFF em produtos selecionados",
  "rating": 4.9,
  "ratingCount": 747,
  "soldCount": 15620,
  "deliveryDate": "em até 7 dias úteis",
  "shippingFee": 6.9,
  "freeShipping": true,
  "variations": [
    {
      "name": "Azul",
      "image": "/__l5e/assets-v1/acff1f20-c4b9-4c06-af85-4b5224312225/toalhas-08.webp",
      "images": [
        "/__l5e/assets-v1/acff1f20-c4b9-4c06-af85-4b5224312225/toalhas-08.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Grafite",
      "image": "/__l5e/assets-v1/9a02d6b6-e8bc-4f32-bac6-3a54466ed186/toalhas-09.webp",
      "images": [
        "/__l5e/assets-v1/9a02d6b6-e8bc-4f32-bac6-3a54466ed186/toalhas-09.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Lunar",
      "image": "/__l5e/assets-v1/26c7dec9-2bd5-4339-b9c9-5d17a9cc96ea/toalhas-10.webp",
      "images": [
        "/__l5e/assets-v1/26c7dec9-2bd5-4339-b9c9-5d17a9cc96ea/toalhas-10.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Rosa",
      "image": "/__l5e/assets-v1/3782cbe6-3ea3-46c0-874d-bf837c9aa534/toalhas-11.webp",
      "images": [
        "/__l5e/assets-v1/3782cbe6-3ea3-46c0-874d-bf837c9aa534/toalhas-11.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Verde",
      "image": "/__l5e/assets-v1/386da487-2409-4461-9e88-a52c593f0ac6/toalhas-12.webp",
      "images": [
        "/__l5e/assets-v1/386da487-2409-4461-9e88-a52c593f0ac6/toalhas-12.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Rosa Claro",
      "image": "/__l5e/assets-v1/1ee984a8-1594-44c4-aee8-0c5cdb7aaa64/toalhas-13.webp",
      "images": [
        "/__l5e/assets-v1/1ee984a8-1594-44c4-aee8-0c5cdb7aaa64/toalhas-13.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Terracota",
      "image": "/__l5e/assets-v1/827d4f52-aeea-4dd3-adae-f81aa5fa3529/toalhas-14.webp",
      "images": [
        "/__l5e/assets-v1/827d4f52-aeea-4dd3-adae-f81aa5fa3529/toalhas-14.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Azul 30245",
      "image": "/__l5e/assets-v1/f1d01e29-53f5-4281-a13a-65068745efe6/toalhas-15.webp",
      "images": [
        "/__l5e/assets-v1/f1d01e29-53f5-4281-a13a-65068745efe6/toalhas-15.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Cobalto 30265",
      "image": "/__l5e/assets-v1/9554717c-c6b8-4b2e-97f8-c9d9e9633de8/toalhas-16.webp",
      "images": [
        "/__l5e/assets-v1/9554717c-c6b8-4b2e-97f8-c9d9e9633de8/toalhas-16.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Bosque 40273",
      "image": "/__l5e/assets-v1/5c2aa4b2-b488-42cd-aebb-c546ca989a7c/toalhas-17.webp",
      "images": [
        "/__l5e/assets-v1/5c2aa4b2-b488-42cd-aebb-c546ca989a7c/toalhas-17.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Grafite 80107",
      "image": "/__l5e/assets-v1/ba94fd65-f0a0-4121-af49-e164e11e8e9b/toalhas-18.webp",
      "images": [
        "/__l5e/assets-v1/ba94fd65-f0a0-4121-af49-e164e11e8e9b/toalhas-18.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Platina 80209",
      "image": "/__l5e/assets-v1/87428f05-6fd7-4b9c-bc48-6ab78705dd46/toalhas-19.webp",
      "images": [
        "/__l5e/assets-v1/87428f05-6fd7-4b9c-bc48-6ab78705dd46/toalhas-19.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Matcha 40209",
      "image": "/__l5e/assets-v1/e0d301e4-4ef1-40de-bcde-c6caa5ae8c8f/toalhas-20.webp",
      "images": [
        "/__l5e/assets-v1/e0d301e4-4ef1-40de-bcde-c6caa5ae8c8f/toalhas-20.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Gris 80203",
      "image": "/__l5e/assets-v1/793cccf4-a7d7-40e0-b64c-88a3165aa027/toalhas-21.webp",
      "images": [
        "/__l5e/assets-v1/793cccf4-a7d7-40e0-b64c-88a3165aa027/toalhas-21.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Lunar 80204",
      "image": "/__l5e/assets-v1/41fe0152-d1b0-4f06-8ebe-5cab833dcac4/toalhas-22.webp",
      "images": [
        "/__l5e/assets-v1/41fe0152-d1b0-4f06-8ebe-5cab833dcac4/toalhas-22.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    },
    {
      "name": "Verde Eucalipto 40239",
      "image": "/__l5e/assets-v1/a5137306-480d-442b-b41f-3904bbd5c7b9/toalhas-23.webp",
      "images": [
        "/__l5e/assets-v1/a5137306-480d-442b-b41f-3904bbd5c7b9/toalhas-23.webp",
        "/__l5e/assets-v1/b699311b-45af-47d8-b0f3-43d92450f9ba/toalhas-02.webp",
        "/__l5e/assets-v1/9a34815b-437b-489c-8d42-4018a82ff297/toalhas-03.webp",
        "/__l5e/assets-v1/07a24fa5-f311-4e7b-ab80-6b61beeb1ccf/toalhas-04.webp",
        "/__l5e/assets-v1/4446f793-45bf-4e94-8383-12ab02474d77/toalhas-05.webp",
        "/__l5e/assets-v1/241065b3-6cf2-4aa0-b1ca-c3ae93f35b9b/toalhas-06.webp"
      ]
    }
  ],
  "offers": [
    {
      "title": "Cupom de frete grátis",
      "description": "Sem gasto mínimo",
      "tone": "mint"
    },
    {
      "title": "Até 85% OFF",
      "description": "em produtos selecionados",
      "tone": "pink"
    }
  ],
  "creatorVideos": [
    { "name": "Experiência real", "video": creatorVideoWebm1.url, "videoMp4": creatorVideo1.url, "avatar": creatorThumb1.url, "thumb": creatorThumb1.url },
    { "name": "Toalha Lumina", "video": creatorVideoWebm2.url, "videoMp4": creatorVideo2.url, "avatar": creatorThumb2.url, "thumb": creatorThumb2.url },
    { "name": "Teste de qualidade", "video": creatorVideoWebm3.url, "videoMp4": creatorVideo3.url, "avatar": creatorThumb3.url, "thumb": creatorThumb3.url },
    { "name": "Detalhes do produto", "video": creatorVideoWebm4.url, "videoMp4": creatorVideo4.url, "avatar": creatorThumb4.url, "thumb": creatorThumb4.url },
    { "name": "Opinião de cliente", "video": creatorVideoWebm5.url, "videoMp4": creatorVideo5.url, "avatar": creatorThumb5.url, "thumb": creatorThumb5.url }
  ],
  "reviewsTotal": 747,
  "reviewsAverage": 4.9,
  "reviewsWithMedia": "747",
  "reviewsBreakdown": [
    {
      "stars": 5,
      "count": "701"
    },
    {
      "stars": 4,
      "count": "46"
    }
  ],
  "reviews": [
    {
      "name": "R**l N**a",
      "date": "Item: Azul",
      "stars": 5,
      "text": "Olá, as toalhas Karsten são maravilhosas, macias e de cores lindas e vibrantes, realmente é enorme e de ótima qualidade, tem uma durabilidade enorme. Eu super recomendo!",
      "avatar": "/__l5e/assets-v1/c3bcdbb8-4141-4e8c-8bdb-5eaeaa609c50/toalhas-24.jpg",
      "avatarColor": "oklch(0.7 0.14 350)",
      "photos": [
        "/__l5e/assets-v1/0540010f-18b7-435e-8c65-1705f75b5d43/toalhas-25.webp",
        "/__l5e/assets-v1/b2ef8c35-47d6-43b8-8665-4b88a4f94699/toalhas-26.webp",
        "/__l5e/assets-v1/82e7df34-bf6f-42d6-aeaf-268d76182283/toalhas-27.webp"
      ]
    },
    {
      "name": "S** P**o",
      "date": "Item: Verde",
      "stars": 5,
      "text": "Muito contente com minha compra. As toalhas são maravilhosas, macias, tecido algodão e realmente tamanho gigante (banhão). A entrega foi super rápida ❤️",
      "avatar": "/__l5e/assets-v1/9bd93896-7d6b-4a30-a28a-a6b94387bc2f/toalhas-28.jpg",
      "avatarColor": "oklch(0.7 0.14 307)",
      "photos": [
        "/__l5e/assets-v1/9f157e3a-25b1-4249-8021-e713cbdfa863/toalhas-29.webp",
        "/__l5e/assets-v1/e39072b4-1c7b-4b56-b1e4-b4b2b07f31dc/toalhas-30.webp",
        "/__l5e/assets-v1/0e2d3c77-6790-4bb2-adc8-41bc55dbf52d/toalhas-31.webp"
      ]
    },
    {
      "name": "J**e C**o",
      "date": "Item: Lunar",
      "stars": 5,
      "text": "É linda, grande só comprem!",
      "avatar": "/__l5e/assets-v1/7db8f498-6ca1-4f75-96b4-8020eb620567/toalhas-32.jpg",
      "avatarColor": "oklch(0.7 0.14 264)",
      "photos": [
        "/__l5e/assets-v1/9a2bff73-0edd-4e04-8c71-cece72e46f41/toalhas-33.webp",
        "/__l5e/assets-v1/316fbd2b-983b-4bc1-8dbc-f98e44a649ac/toalhas-34.webp",
        "/__l5e/assets-v1/c48ed6f7-d701-45e3-8746-4b0911afca7a/toalhas-35.webp",
        "/__l5e/assets-v1/21e482d8-4684-415c-acc5-c014981f2b03/toalhas-36.webp"
      ]
    },
    {
      "name": "R**l N**a",
      "date": "Compras verificadas",
      "stars": 5,
      "text": "Genteeeee, podem comprar sem medo! Elas são perfeitas, exatamente como ela mostra. Comprei na segunda e hoje sexta-feira, já chegou! O preço é super justo. Uma toalha dessas na loja custa R$90,0. Só comprem, vocês não vão se arrepender!",
      "avatar": "/__l5e/assets-v1/325362e3-e1f8-4672-8a8c-215f79e79aa0/toalhas-37.jpg",
      "avatarColor": "oklch(0.7 0.14 221)",
      "photos": [
        "/__l5e/assets-v1/cfe746d0-eb49-42bb-aec6-c4b6637b959b/toalhas-38.webp",
        "/__l5e/assets-v1/b4a26071-81cf-4094-8ebc-626323d55eca/toalhas-39.webp"
      ]
    },
    {
      "name": "S** P**o",
      "date": "Compras verificadas",
      "stars": 5,
      "text": "Perfeição define esta toalha macia, elegante, medidas perfeitas com a descrição. Uma das melhores compras qeu eu realizei aqui na plataforma. ❤️❤️❤️",
      "avatar": "/__l5e/assets-v1/ac2274ed-b0b9-494a-a3c7-442e8eee0a07/toalhas-40.jpg",
      "avatarColor": "oklch(0.7 0.14 178)",
      "photos": [
        "/__l5e/assets-v1/dff7a0a5-4b74-41af-9c09-3bb2128b7b72/toalhas-41.webp",
        "/__l5e/assets-v1/333548a3-f579-42a9-9bb3-617848e78f4f/toalhas-42.webp",
        "/__l5e/assets-v1/5a429acc-3252-4c69-af3f-f30eec651ff6/toalhas-43.webp",
        "/__l5e/assets-v1/749bda80-0854-4ca9-ba99-bdef42a4a097/toalhas-44.webp",
        "/__l5e/assets-v1/03ce1e17-4ca0-4bcd-a8a5-6d3b2f71340d/toalhas-45.webp"
      ]
    },
    {
      "name": "M**a",
      "date": "Compras verificadas",
      "stars": 5,
      "text": "Macia, grossa, seca super bem. Tamanho ótimo. Minha nova toalha favorita.",
      "avatar": "/__l5e/assets-v1/e2a1e798-cba6-4c6f-9992-989ddff71041/toalhas-46.jpg",
      "avatarColor": "oklch(0.7 0.14 135)",
      "photos": [
        "/__l5e/assets-v1/62ec97c2-d33c-49f1-b100-dce38593eadd/toalhas-47.webp",
        "/__l5e/assets-v1/ec40f117-1424-4bb9-8b61-53d79b49e948/toalhas-48.webp"
      ]
    },
    {
      "name": "T**a",
      "date": "Compras verificadas",
      "stars": 5,
      "text": "Gostei bastante, ótimo material, o acabamento é bem feito achei elas lindas, comprei 2 kits ",
      "avatar": "",
      "avatarColor": "oklch(0.7 0.14 92)",
      "photos": [
        "/__l5e/assets-v1/9f09b43e-ac99-431b-9eeb-0f7caf42908b/toalhas-50.webp",
        "/__l5e/assets-v1/9c71415a-fb0f-49fc-831b-46676ba1e485/toalhas-51.webp",
        "/__l5e/assets-v1/9145ec15-a8e7-4737-a8f1-b8b534592a65/toalhas-52.webp",
        "/__l5e/assets-v1/30bc5e9b-879f-4559-8852-b41efa5c4488/toalhas-53.webp",
        "/__l5e/assets-v1/601128da-1134-4bf8-ab53-f94f508ce49f/toalhas-54.webp"
      ]
    }
  ],
  "store": {
    "name": "Mania De Enxoval",
    "storeReviews": "747",
    "soldCount": "1698",
    "responseRate": "96%",
    "onTimeRate": "97%",
    "avatarColor": "oklch(0.588 0.233 12.18)",
    "logo": "/__l5e/assets-v1/c5e0fe66-193f-48e1-b31f-71cc585177d6/toalhas-07.png"
  },
  "moreFromStore": [],
  "description": [
    "Transforme sua rotina de banho em um verdadeiro ritual de conforto e sofisticação com o Jogo de Toalhas 4 Peças Lumina. Criado para quem valoriza qualidade, durabilidade e um toque de elegância no dia a dia, esse conjunto é ideal para renovar o enxoval do banheiro.",
    "As toalhas Lumina são confeccionadas com corpo 100% algodão e fio penteado de alta qualidade, garantindo textura macia ao toque e excelente absorção da umidade.",
    "O acabamento Antipilling evita a formação de bolinhas no tecido. As peças são pré-encolhidas, reduzindo deformações após a lavagem e prolongando a vida útil do produto.",
    "Com gramatura de 500g/m², as toalhas equilibram leveza e desempenho. A barra decorativa trabalhada e as cores modernas valorizam qualquer ambiente.",
    "O conjunto inclui 2 Toalhas Banhão de 86 cm x 1,50 m e 2 Toalhas de Rosto de 48 cm x 80 cm."
  ],
  "specs": [
    {
      "label": "Composição",
      "value": "100% algodão"
    },
    {
      "label": "Gramatura",
      "value": "500g/m²"
    },
    {
      "label": "Fio",
      "value": "Penteado"
    },
    {
      "label": "Toalhas Banhão",
      "value": "2 peças · 86 x 150 cm"
    },
    {
      "label": "Toalhas de Rosto",
      "value": "2 peças · 48 x 80 cm"
    },
    {
      "label": "Conteúdo",
      "value": "Jogo com 4 peças"
    }
  ],
  "differentials": [
    "Alta absorção e toque macio",
    "Acabamento Antipilling, não forma bolinhas",
    "Peças pré-encolhidas",
    "Barra decorativa trabalhada",
    "16 opções de cores"
  ],
  "warranty": [
    "Devolução gratuita em até 30 dias",
    "Compra protegida",
    "Cancelamento fácil"
  ],
  "recommendations": []
};

export const orderBumps: OrderBump[] = [
  {
    "id": "kit-extra-azul",
    "title": "Leve mais 1 Jogo Lumina — Azul (4 peças)",
    "price": 29.9,
    "originalPrice": 39.9,
    "image": "/__l5e/assets-v1/acff1f20-c4b9-4c06-af85-4b5224312225/toalhas-08.webp"
  },
  {
    "id": "kit-extra-grafite",
    "title": "Leve mais 1 Jogo Lumina — Grafite (4 peças)",
    "price": 29.9,
    "originalPrice": 39.9,
    "image": "/__l5e/assets-v1/9a02d6b6-e8bc-4f32-bac6-3a54466ed186/toalhas-09.webp"
  },
  {
    "id": "kit-extra-verde",
    "title": "Leve mais 1 Jogo Lumina — Verde (4 peças)",
    "price": 29.9,
    "originalPrice": 39.9,
    "image": "/__l5e/assets-v1/386da487-2409-4461-9e88-a52c593f0ac6/toalhas-12.webp"
  }
];

/** Combos mostrados na página do produto; a adição real acontece no checkout. */
export const combos: ComboOption[] = [
  {
    "id": "kit-1",
    "title": "1 Jogo de Toalhas Lumina",
    "subtitle": "4 peças",
    "price": 39.9,
    "originalPrice": 199.9,
    "image": "/__l5e/assets-v1/9b7c335f-88fc-4494-aa28-9776dfe5bcd4/toalhas-01.webp"
  },
  {
    "id": "kit-2",
    "title": "2 Jogos de Toalhas Lumina",
    "subtitle": "8 peças",
    "price": 79.8,
    "originalPrice": 399.8,
    "image": "/__l5e/assets-v1/9a02d6b6-e8bc-4f32-bac6-3a54466ed186/toalhas-09.webp"
  },
  {
    "id": "kit-3",
    "title": "3 Jogos de Toalhas Lumina",
    "subtitle": "12 peças",
    "price": 119.7,
    "originalPrice": 599.7,
    "image": "/__l5e/assets-v1/386da487-2409-4461-9e88-a52c593f0ac6/toalhas-12.webp"
  }
];
