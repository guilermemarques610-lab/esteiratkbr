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
  video: string;
  avatar: string;
  thumb: string;
}

export interface Review {
  name: string;
  date: string;
  stars: number;
  text: string;
  avatar: string;
  avatarColor: string;
  photos: string[];
}

export interface Variation {
  name: string;
  image: string;
  images: string[];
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

export interface OrderBump {
  id: string;
  title: string;
  price: number;
  originalPrice: number;
  image: string;
}

export interface ComboOption {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  originalPrice: number;
  image: string;
}

export const currency = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const product: Product = {
  "id": "9478386319677",
  "title": "Sofá Cama Bloom 3 Lugares Tecido Bouclé - Sofá na Caixa | Vira cama em 1 segundo, montagem sem ferramentas",
  "images": [
    "/__l5e/assets-v1/2cd1000e-e09c-46ed-b98f-ab54a92cbd3a/bloom-cinza-1.jpg",
    "/__l5e/assets-v1/c19b143d-5a9e-4679-8c20-f76c2363159f/bloom-cinza-2.webp",
    "/__l5e/assets-v1/01c7564b-9358-47cf-ba61-f750ec15a9c7/bloom-cinza-3.webp",
    "/__l5e/assets-v1/5bec1dfd-faad-4e93-be50-91444e8e48df/bloom-cinza-4.jpg",
    "/__l5e/assets-v1/4d9f9fa3-5440-43dc-9dee-72b539d01ae2/bloom-cinza-5.png",
    "/__l5e/assets-v1/4980d4a1-4165-4978-8d11-33c5e2fcca9a/bloom-cinza-6.png",
    "/__l5e/assets-v1/eb1cc425-5a91-4cf2-a734-0a507dbf64d5/bloom-cinza-7.webp",
    "/__l5e/assets-v1/376e4dca-336c-4d42-a958-359200a9382e/bloom-cinza-8.webp",
    "/__l5e/assets-v1/cf170756-79d9-447d-9145-46cf76f4e015/bloom-cinza-9.png",
    "/__l5e/assets-v1/ee235b37-ef85-4ba0-be95-9515bd3682f0/bloom-cinza-10.png",
    "/__l5e/assets-v1/ab0603eb-844b-480e-94ba-761493b55e37/bloom-cinza-11.png"
  ],
  "discountPercent": 94,
  "price": 197.0,
  "originalPrice": 3180.55,
  "couponText": "Desconto de 25%, máximo de R$ 15",
  "bonusText": "Economize 8% com bônus",
  "rating": 4.8,
  "ratingCount": 125,
  "soldCount": 1536,
  "deliveryDate": "25/09",
  "shippingFee": 20.9,
  "freeShipping": true,
  "variations": [
    {
      "name": "Bouclé Cinza",
      "image": "/__l5e/assets-v1/2cd1000e-e09c-46ed-b98f-ab54a92cbd3a/bloom-cinza-1.jpg",
      "images": [
        "/__l5e/assets-v1/2cd1000e-e09c-46ed-b98f-ab54a92cbd3a/bloom-cinza-1.jpg",
        "/__l5e/assets-v1/c19b143d-5a9e-4679-8c20-f76c2363159f/bloom-cinza-2.webp",
        "/__l5e/assets-v1/01c7564b-9358-47cf-ba61-f750ec15a9c7/bloom-cinza-3.webp",
        "/__l5e/assets-v1/5bec1dfd-faad-4e93-be50-91444e8e48df/bloom-cinza-4.jpg",
        "/__l5e/assets-v1/4d9f9fa3-5440-43dc-9dee-72b539d01ae2/bloom-cinza-5.png",
        "/__l5e/assets-v1/4980d4a1-4165-4978-8d11-33c5e2fcca9a/bloom-cinza-6.png",
        "/__l5e/assets-v1/eb1cc425-5a91-4cf2-a734-0a507dbf64d5/bloom-cinza-7.webp",
        "/__l5e/assets-v1/376e4dca-336c-4d42-a958-359200a9382e/bloom-cinza-8.webp",
        "/__l5e/assets-v1/cf170756-79d9-447d-9145-46cf76f4e015/bloom-cinza-9.png",
        "/__l5e/assets-v1/ee235b37-ef85-4ba0-be95-9515bd3682f0/bloom-cinza-10.png",
        "/__l5e/assets-v1/ab0603eb-844b-480e-94ba-761493b55e37/bloom-cinza-11.png"
      ]
    },
    {
      "name": "Bouclé Linho",
      "image": "/__l5e/assets-v1/2320ddf1-9568-44ab-81fd-826ae5d0ba8e/cor-linho-1.webp",
      "images": [
        "/__l5e/assets-v1/2320ddf1-9568-44ab-81fd-826ae5d0ba8e/cor-linho-1.webp",
        "/__l5e/assets-v1/77998610-5b86-4315-8195-9943d44a8593/cor-linho-2.png",
        "/__l5e/assets-v1/971bb199-97b1-4779-a10b-c2510e43f038/cor-linho-3.png",
        "/__l5e/assets-v1/52b40661-a74b-4272-8764-da2498efffcd/cor-linho-4.webp",
        "/__l5e/assets-v1/0e71599e-9a7b-45fa-ab9a-1da5308cb895/cor-linho-5.png",
        "/__l5e/assets-v1/c3e5193a-34e9-4710-a6e6-a44f2ab07c5b/cor-linho-6.png"
      ]
    },
    {
      "name": "Bouclé Verde Musgo",
      "image": "/__l5e/assets-v1/89bc98b9-8b08-42fa-adaf-12ba5bb5d702/cor-verde-musgo-1.webp",
      "images": [
        "/__l5e/assets-v1/89bc98b9-8b08-42fa-adaf-12ba5bb5d702/cor-verde-musgo-1.webp",
        "/__l5e/assets-v1/c33dcc49-299c-4729-a05b-a837430dbfd2/cor-verde-musgo-2.png",
        "/__l5e/assets-v1/8f6f4144-fb46-4aa9-9f58-5c52e3486f99/cor-verde-musgo-3.png",
        "/__l5e/assets-v1/cc468a0f-6b98-4fef-bcb8-42eef6e04769/cor-verde-musgo-4.webp",
        "/__l5e/assets-v1/3bd9d87b-451d-4495-b84e-549790d717e4/cor-verde-musgo-5.webp",
        "/__l5e/assets-v1/e00b0d72-e754-4234-9970-7eee96234afb/cor-verde-musgo-6.webp"
      ]
    },
    {
      "name": "Bouclé Azul Marinho",
      "image": "/__l5e/assets-v1/1f1caba1-a1e3-408c-ad38-7c8cfac05a1f/cor-azul-marinho-1.webp",
      "images": [
        "/__l5e/assets-v1/1f1caba1-a1e3-408c-ad38-7c8cfac05a1f/cor-azul-marinho-1.webp",
        "/__l5e/assets-v1/8be5a983-b8b7-4436-b7a1-b10b913d51b7/cor-azul-marinho-2.webp",
        "/__l5e/assets-v1/1ce7a8b3-f9aa-41dd-add5-288531486512/cor-azul-marinho-3.webp",
        "/__l5e/assets-v1/3d13a282-4fb5-4859-8037-bbe4a90ef2ed/cor-azul-marinho-4.webp",
        "/__l5e/assets-v1/f5e5e1ef-aaf8-4a87-8474-446d28c1268b/cor-azul-marinho-5.webp",
        "/__l5e/assets-v1/cc4edde8-8940-41ac-9122-4ead2c6d6520/cor-azul-marinho-6.png"
      ]
    },
    {
      "name": "Bouclé Marrom",
      "image": "/__l5e/assets-v1/b4062753-9c67-481e-ab8c-2d13be7a4c15/cor-marrom-1.webp",
      "images": [
        "/__l5e/assets-v1/b4062753-9c67-481e-ab8c-2d13be7a4c15/cor-marrom-1.webp",
        "/__l5e/assets-v1/c046deff-6423-42f5-b395-8bbb9f408e5b/cor-marrom-2.png",
        "/__l5e/assets-v1/ba621ffd-5c3e-437d-9c8c-6db1f050332f/cor-marrom-3.png",
        "/__l5e/assets-v1/1718b3dc-571f-4b98-bbef-aab1f139984a/cor-marrom-4.png",
        "/__l5e/assets-v1/24882f45-1cab-4e18-b837-752afb2d2d55/cor-marrom-5.png",
        "/__l5e/assets-v1/e45921e1-4fab-4c18-95b6-a12aeb6559c6/cor-marrom-6.png"
      ]
    },
    {
      "name": "Bouclé Laranja",
      "image": "/__l5e/assets-v1/6a126bcf-dae1-42c4-a6ce-fa8f44f025b0/cor-laranja-1.webp",
      "images": [
        "/__l5e/assets-v1/6a126bcf-dae1-42c4-a6ce-fa8f44f025b0/cor-laranja-1.webp",
        "/__l5e/assets-v1/95ba8502-dc3d-4e02-82d4-6d75379b0545/cor-laranja-2.webp",
        "/__l5e/assets-v1/42eaabc3-4a9c-4d6b-b786-75ce6950809d/cor-laranja-3.webp",
        "/__l5e/assets-v1/3dcb2835-c0ae-4192-b637-1622f996bca4/cor-laranja-4.png",
        "/__l5e/assets-v1/80d01e4e-1082-46e8-a433-a9b00cd5af23/cor-laranja-5.webp",
        "/__l5e/assets-v1/fe379e11-9b2c-4b3a-bd0b-79178b1c492a/cor-laranja-6.png"
      ]
    }
  ],
  "offers": [
    {
      "title": "Cupom de envio",
      "description": "Desconto de R$ 5 no frete em pedidos acima de R$ 109",
      "tone": "mint"
    },
    {
      "title": "25% OFF",
      "description": "nos pedidos acima de R$ 80",
      "tone": "pink"
    }
  ],
  "creatorVideos": [
    {
      "name": "Ju Andrade",
      "video": "/__l5e/assets-v1/44eec11f-a273-4eeb-b91e-f1a45cbd00e4/video-v1.mp4",
      "avatar": "/__l5e/assets-v1/f9500e38-cf19-47b6-94e5-0d2387baa263/thumb-v1.jpg",
      "thumb": "/__l5e/assets-v1/f9500e38-cf19-47b6-94e5-0d2387baa263/thumb-v1.jpg"
    },
    {
      "name": "Casa da Rafa",
      "video": "/__l5e/assets-v1/5dc20745-7e16-4c99-8e6c-404b3c21f976/video-v2.mp4",
      "avatar": "/__l5e/assets-v1/fe2b2585-82b9-4322-805e-9983dc5eee5f/thumb-v2.jpg",
      "thumb": "/__l5e/assets-v1/fe2b2585-82b9-4322-805e-9983dc5eee5f/thumb-v2.jpg"
    },
    {
      "name": "Bia Monteiro",
      "video": "/__l5e/assets-v1/29c3ad4c-94db-4d7e-8425-56a85cfeee5d/video-v3.mp4",
      "avatar": "/__l5e/assets-v1/e31f90c9-e0f3-437d-ae65-4cd1ba89e8b5/thumb-v3.jpg",
      "thumb": "/__l5e/assets-v1/e31f90c9-e0f3-437d-ae65-4cd1ba89e8b5/thumb-v3.jpg"
    },
    {
      "name": "Lar da Nay",
      "video": "/__l5e/assets-v1/ddcfdb8e-198d-4b67-a64b-3455d999017b/video-v4.mp4",
      "avatar": "/__l5e/assets-v1/ee6b5f35-1010-4972-9c3b-1c89bf40200c/thumb-v4.jpg",
      "thumb": "/__l5e/assets-v1/ee6b5f35-1010-4972-9c3b-1c89bf40200c/thumb-v4.jpg"
    },
    {
      "name": "Deco com Léo",
      "video": "/__l5e/assets-v1/5b553ad1-9be2-4368-8ab0-0a9ac8c91c4f/video-v5.mp4",
      "avatar": "/__l5e/assets-v1/947060f4-2be6-44cd-a47e-a593d469adbb/thumb-v5.jpg",
      "thumb": "/__l5e/assets-v1/947060f4-2be6-44cd-a47e-a593d469adbb/thumb-v5.jpg"
    }
  ],
  "reviewsTotal": 1536,
  "reviewsAverage": 4.8,
  "reviewsWithMedia": "1,5 mil",
  "reviewsBreakdown": [
    {
      "stars": 5,
      "count": "1091"
    },
    {
      "stars": 4,
      "count": "445"
    }
  ],
  "reviews": [
    {
      "name": "fe****a",
      "date": "2026-09-10 00:20:14",
      "stars": 5,
      "text": "Chegou em 4 dias na caixa, montei sozinha em uns 3 minutos sem ferramenta nenhuma. O bouclê é macio e não solta fiapo, meu gato subiu e não arranhou. Virou cama de casal em 1 segundo, dormi melhor que na minha cama.",
      "avatar": "/__l5e/assets-v1/7cb9df3f-4845-438a-a075-8c10d50e3bd8/cor-cinza-2.webp",
      "avatarColor": "oklch(0.7 0.14 350)",
      "photos": [
        "/__l5e/assets-v1/7cb9df3f-4845-438a-a075-8c10d50e3bd8/cor-cinza-2.webp",
        "/__l5e/assets-v1/5c96c305-af94-436f-ab5e-f2314591f599/cor-cinza-3.webp",
        "/__l5e/assets-v1/9cf048a9-1059-42bf-a5e3-92175820ee8e/cor-cinza-4.jpg",
        "/__l5e/assets-v1/62751f69-df15-41b8-a9c4-db169aa2e02d/cor-cinza-5.png"
      ]
    },
    {
      "name": "ju***a",
      "date": "2026-09-11 01:21:14",
      "stars": 5,
      "text": "Amei! Peguei nessa promoção maravilhosa e ainda tô sem acreditar no preço. A cor cinza combinou com tudo na sala, parece muito mais caro do que paguei.",
      "avatar": "/__l5e/assets-v1/77998610-5b86-4315-8195-9943d44a8593/cor-linho-2.png",
      "avatarColor": "oklch(0.7 0.14 300)",
      "photos": [
        "/__l5e/assets-v1/62751f69-df15-41b8-a9c4-db169aa2e02d/cor-cinza-5.png",
        "/__l5e/assets-v1/fc4a1408-d068-4bba-bd83-17b0ee495cb4/cor-cinza-6.png",
        "/__l5e/assets-v1/77998610-5b86-4315-8195-9943d44a8593/cor-linho-2.png"
      ]
    },
    {
      "name": "A**e B**a",
      "date": "2026-09-12 02:22:14",
      "stars": 5,
      "text": "A caixa vem bem lacrada, chegou tudo certinho. Só achei que ia ser menor, ele é grande e bem confortável mesmo. Espuma firme, não afunda.",
      "avatar": "/__l5e/assets-v1/c33dcc49-299c-4729-a05b-a837430dbfd2/cor-verde-musgo-2.png",
      "avatarColor": "oklch(0.7 0.14 250)",
      "photos": [
        "/__l5e/assets-v1/971bb199-97b1-4779-a10b-c2510e43f038/cor-linho-3.png",
        "/__l5e/assets-v1/52b40661-a74b-4272-8764-da2498efffcd/cor-linho-4.webp",
        "/__l5e/assets-v1/0e71599e-9a7b-45fa-ab9a-1da5308cb895/cor-linho-5.png",
        "/__l5e/assets-v1/c3e5193a-34e9-4710-a6e6-a44f2ab07c5b/cor-linho-6.png"
      ]
    },
    {
      "name": "e**",
      "date": "2026-09-13 03:23:14",
      "stars": 5,
      "text": "Comprei pra sala pequena e caiu como uma luva. De sofá cabe 3 pessoas, de cama fica enorme. Meu marido dorme aqui vendo filme todo fim de semana kkk",
      "avatar": "/__l5e/assets-v1/8be5a983-b8b7-4436-b7a1-b10b913d51b7/cor-azul-marinho-2.webp",
      "avatarColor": "oklch(0.7 0.14 200)",
      "photos": [
        "/__l5e/assets-v1/c3e5193a-34e9-4710-a6e6-a44f2ab07c5b/cor-linho-6.png",
        "/__l5e/assets-v1/c33dcc49-299c-4729-a05b-a837430dbfd2/cor-verde-musgo-2.png",
        "/__l5e/assets-v1/8f6f4144-fb46-4aa9-9f58-5c52e3486f99/cor-verde-musgo-3.png"
      ]
    },
    {
      "name": "is**a",
      "date": "2026-09-14 04:24:14",
      "stars": 5,
      "text": "Tipo de uso: recebo bastante visita. Aberto virou cama de hóspede e ninguém reclamou. O tecido limpa com pano úmido, já testei com café derramado e saiu.",
      "avatar": "/__l5e/assets-v1/c046deff-6423-42f5-b395-8bbb9f408e5b/cor-marrom-2.png",
      "avatarColor": "oklch(0.7 0.14 160)",
      "photos": [
        "/__l5e/assets-v1/cc468a0f-6b98-4fef-bcb8-42eef6e04769/cor-verde-musgo-4.webp",
        "/__l5e/assets-v1/3bd9d87b-451d-4495-b84e-549790d717e4/cor-verde-musgo-5.webp",
        "/__l5e/assets-v1/e00b0d72-e754-4234-9970-7eee96234afb/cor-verde-musgo-6.webp",
        "/__l5e/assets-v1/8be5a983-b8b7-4436-b7a1-b10b913d51b7/cor-azul-marinho-2.webp"
      ]
    },
    {
      "name": "A**✨",
      "date": "2026-09-15 05:25:14",
      "stars": 5,
      "text": "Qualidade muito acima do que eu esperava por esse valor. Montagem por fivela, encaixa e pronto. Recomendo demais.",
      "avatar": "/__l5e/assets-v1/95ba8502-dc3d-4e02-82d4-6d75379b0545/cor-laranja-2.webp",
      "avatarColor": "oklch(0.7 0.14 120)",
      "photos": [
        "/__l5e/assets-v1/8be5a983-b8b7-4436-b7a1-b10b913d51b7/cor-azul-marinho-2.webp",
        "/__l5e/assets-v1/1ce7a8b3-f9aa-41dd-add5-288531486512/cor-azul-marinho-3.webp",
        "/__l5e/assets-v1/3d13a282-4fb5-4859-8037-bbe4a90ef2ed/cor-azul-marinho-4.webp"
      ]
    },
    {
      "name": "s**_",
      "date": "2026-09-10 06:26:14",
      "stars": 5,
      "text": "Sofá cama perfeito, veio sem nenhum defeito, bem embalado dentro da caixa. Entrega rápida pro interior.",
      "avatar": "/__l5e/assets-v1/c19b143d-5a9e-4679-8c20-f76c2363159f/bloom-cinza-2.webp",
      "avatarColor": "oklch(0.7 0.14 80)",
      "photos": [
        "/__l5e/assets-v1/f5e5e1ef-aaf8-4a87-8474-446d28c1268b/cor-azul-marinho-5.webp",
        "/__l5e/assets-v1/cc4edde8-8940-41ac-9122-4ead2c6d6520/cor-azul-marinho-6.png",
        "/__l5e/assets-v1/c046deff-6423-42f5-b395-8bbb9f408e5b/cor-marrom-2.png",
        "/__l5e/assets-v1/ba621ffd-5c3e-437d-9c8c-6db1f050332f/cor-marrom-3.png"
      ]
    },
    {
      "name": "K**n",
      "date": "2026-09-11 07:27:14",
      "stars": 5,
      "text": "Chegou super rapidinho, comprei na promoção. Bouclê fofinho, cor linho igual da foto, sem surpresa.",
      "avatar": "/__l5e/assets-v1/eb1cc425-5a91-4cf2-a734-0a507dbf64d5/bloom-cinza-7.webp",
      "avatarColor": "oklch(0.7 0.14 40)",
      "photos": [
        "/__l5e/assets-v1/ba621ffd-5c3e-437d-9c8c-6db1f050332f/cor-marrom-3.png",
        "/__l5e/assets-v1/1718b3dc-571f-4b98-bbef-aab1f139984a/cor-marrom-4.png",
        "/__l5e/assets-v1/24882f45-1cab-4e18-b837-752afb2d2d55/cor-marrom-5.png"
      ]
    },
    {
      "name": "T**a P**s",
      "date": "2026-09-12 08:28:14",
      "stars": 4,
      "text": "Entrega rápida e produto ótimo. Tirei uma estrela só porque a caixa veio um pouco amassada, mas o sofá está perfeito.",
      "avatar": "/__l5e/assets-v1/7cb9df3f-4845-438a-a075-8c10d50e3bd8/cor-cinza-2.webp",
      "avatarColor": "oklch(0.7 0.14 20)",
      "photos": [
        "/__l5e/assets-v1/e45921e1-4fab-4c18-95b6-a12aeb6559c6/cor-marrom-6.png",
        "/__l5e/assets-v1/95ba8502-dc3d-4e02-82d4-6d75379b0545/cor-laranja-2.webp",
        "/__l5e/assets-v1/42eaabc3-4a9c-4d6b-b786-75ce6950809d/cor-laranja-3.webp",
        "/__l5e/assets-v1/3dcb2835-c0ae-4192-b637-1622f996bca4/cor-laranja-4.png"
      ]
    },
    {
      "name": "N**a D**e",
      "date": "2026-09-13 00:29:14",
      "stars": 5,
      "text": "Muito bom, comprem sem medo. Já é o segundo que compro, um pra sala e um pro escritório.",
      "avatar": "/__l5e/assets-v1/77998610-5b86-4315-8195-9943d44a8593/cor-linho-2.png",
      "avatarColor": "oklch(0.7 0.14 340)",
      "photos": [
        "/__l5e/assets-v1/3dcb2835-c0ae-4192-b637-1622f996bca4/cor-laranja-4.png",
        "/__l5e/assets-v1/80d01e4e-1082-46e8-a433-a9b00cd5af23/cor-laranja-5.webp",
        "/__l5e/assets-v1/fe379e11-9b2c-4b3a-bd0b-79178b1c492a/cor-laranja-6.png"
      ]
    },
    {
      "name": "n**a d** l**ê",
      "date": "2026-09-14 01:30:14",
      "stars": 5,
      "text": "Montagem realmente sem ferramenta, minha filha de 12 anos ajudou. Ficou firme, não balança.",
      "avatar": "/__l5e/assets-v1/c33dcc49-299c-4729-a05b-a837430dbfd2/cor-verde-musgo-2.png",
      "avatarColor": "oklch(0.7 0.14 290)",
      "photos": [
        "/__l5e/assets-v1/c19b143d-5a9e-4679-8c20-f76c2363159f/bloom-cinza-2.webp",
        "/__l5e/assets-v1/01c7564b-9358-47cf-ba61-f750ec15a9c7/bloom-cinza-3.webp",
        "/__l5e/assets-v1/5bec1dfd-faad-4e93-be50-91444e8e48df/bloom-cinza-4.jpg",
        "/__l5e/assets-v1/4d9f9fa3-5440-43dc-9dee-72b539d01ae2/bloom-cinza-5.png"
      ]
    },
    {
      "name": "D**a G**s",
      "date": "2026-09-15 02:31:14",
      "stars": 5,
      "text": "Só deu pra comprar nessa promoção kkkk e valeu cada centavo. Espuma de alta densidade mesmo, não murcha.",
      "avatar": "/__l5e/assets-v1/8be5a983-b8b7-4436-b7a1-b10b913d51b7/cor-azul-marinho-2.webp",
      "avatarColor": "oklch(0.7 0.14 230)",
      "photos": [
        "/__l5e/assets-v1/4d9f9fa3-5440-43dc-9dee-72b539d01ae2/bloom-cinza-5.png",
        "/__l5e/assets-v1/4980d4a1-4165-4978-8d11-33c5e2fcca9a/bloom-cinza-6.png",
        "/__l5e/assets-v1/eb1cc425-5a91-4cf2-a734-0a507dbf64d5/bloom-cinza-7.webp"
      ]
    },
    {
      "name": "B**s",
      "date": "2026-09-10 03:32:14",
      "stars": 5,
      "text": "Uso todo dia como cama há 2 meses e continua igual do primeiro dia. Pet friendly de verdade, tenho 2 cachorros.",
      "avatar": "/__l5e/assets-v1/c046deff-6423-42f5-b395-8bbb9f408e5b/cor-marrom-2.png",
      "avatarColor": "oklch(0.7 0.14 180)",
      "photos": [
        "/__l5e/assets-v1/376e4dca-336c-4d42-a958-359200a9382e/bloom-cinza-8.webp",
        "/__l5e/assets-v1/cf170756-79d9-447d-9145-46cf76f4e015/bloom-cinza-9.png",
        "/__l5e/assets-v1/ee235b37-ef85-4ba0-be95-9515bd3682f0/bloom-cinza-10.png",
        "/__l5e/assets-v1/ab0603eb-844b-480e-94ba-761493b55e37/bloom-cinza-11.png"
      ]
    }
  ],
  "store": {
    "name": "Sofá na Caixa Oficial",
    "storeReviews": "13,9 mil",
    "soldCount": "15705",
    "responseRate": "96%",
    "onTimeRate": "97%",
    "avatarColor": "oklch(0.588 0.233 12.18)"
  },
  "moreFromStore": [
    {
      "id": "poltrona-bloom-boucle-cinza",
      "title": "Poltrona do Sofá Cama Bloom Tecido Bouclé Cinza - Sofá na Caixa",
      "price": 1479.1,
      "originalPrice": 1716.04,
      "image": "/__l5e/assets-v1/ca142ffc-434b-4900-9b78-9ca8b91d2df9/poltrona-cinza-1.webp",
      "tag": "-20%",
      "offLabel": "14% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "chaise-apoio-de-pe-bloom-cinza",
      "title": "Chaise / Apoio de pé Sofá Cama Bloom Tecido Bouclé Cinza",
      "price": 1285.38,
      "originalPrice": 1469.13,
      "image": "/__l5e/assets-v1/3650bf21-eed5-45e2-ada6-f68eca92a1d1/chaise-cinza-1.webp",
      "tag": "-20%",
      "offLabel": "13% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "sofa-cama-nest-boucle-linho",
      "title": "Sofá Cama Nest Tecido Bouclé Linho - Sofá na Caixa",
      "price": 4079.1,
      "originalPrice": 4533.33,
      "image": "/__l5e/assets-v1/d524650d-7f1b-4fa0-9de5-2ef018c52411/nest-linho-1.webp",
      "tag": "-20%",
      "offLabel": "10% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "sofa-cama-bloom-area-externa-linho",
      "title": "Sofá Cama Bloom Área Externa Linho - Sofá na Caixa",
      "price": 2679.1,
      "originalPrice": 5999.0,
      "image": "/__l5e/assets-v1/45f5de51-4e91-4e8a-b6f0-7ba84358f0ef/area-externa-linho-1.jpg",
      "tag": "-20%",
      "offLabel": "55% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    }
  ],
  "description": [
    "O Sofá Cama Bloom chega compactado dentro de uma caixa, sobe escada e passa em porta estreita sem dor de cabeça. Em poucos minutos você tem um sofá de 3 lugares que se transforma em cama de verdade.",
    "Tecido Bouclé LuxBlend pet-friendly: bouclê sofisticado e de alta resistência, aguenta arranhões de cães e gatos sem desfiar. A limpeza é fácil, só um paninho úmido, e o toque macio dura anos de uso diário.",
    "Espuma GrowTech® de alta densidade: enchimento exclusivo que mantém o formato e o conforto por muito mais tempo que as espumas tradicionais.",
    "Montagem Fast Click sem ferramentas: encaixe por fivelas que une os módulos em minutos. Remonte, amplie ou reorganize o sofá conforme a sua sala pede.",
    "Vira cama em 1 segundo: basta puxar o assento para frente para transformar o sofá em cama de casal, ideal para receber visitas ou dormir vendo série.",
    "Retirada do produto da caixa: o produto é enviado compactado para facilitar o transporte. Para garantir a qualidade, recomendamos abrir a caixa e retirar o produto da embalagem em até 15 dias após o recebimento."
  ],
  "specs": [
    {
      "label": "Largura",
      "value": "188 cm"
    },
    {
      "label": "Altura",
      "value": "65 cm"
    },
    {
      "label": "Profundidade",
      "value": "88 cm"
    },
    {
      "label": "Tecido",
      "value": "Bouclé LuxBlend pet-friendly"
    },
    {
      "label": "Enchimento",
      "value": "Espuma GrowTech® alta densidade"
    },
    {
      "label": "Lugares",
      "value": "3 lugares · vira cama de casal"
    },
    {
      "label": "Montagem",
      "value": "Fast Click, sem ferramentas"
    },
    {
      "label": "Conteúdo",
      "value": "1 sofá cama compactado na caixa"
    }
  ],
  "differentials": [
    "Vem na caixa: passa em porta estreita e sobe escada",
    "Vira cama de casal em 1 segundo",
    "Tecido bouclê pet-friendly, não desfia",
    "Espuma GrowTech® que não murcha",
    "Montagem por fivela em minutos, sem ferramentas"
  ],
  "warranty": [
    "10 dias de teste em casa",
    "Devolução gratuita",
    "Garantia de 1 ano contra defeito de fabricação",
    "Garantia de satisfação: não gostou, devolvemos"
  ],
  "recommendations": [
    {
      "id": "sofa-cama-nest-boucle-linho",
      "title": "Sofá Cama Nest Tecido Bouclé Linho - Sofá na Caixa",
      "price": 4079.1,
      "originalPrice": 4533.33,
      "image": "/__l5e/assets-v1/d524650d-7f1b-4fa0-9de5-2ef018c52411/nest-linho-1.webp",
      "tag": "-20%",
      "offLabel": "10% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "sofa-cama-bloom-area-externa-linho",
      "title": "Sofá Cama Bloom Área Externa Linho - Sofá na Caixa",
      "price": 2679.1,
      "originalPrice": 5999.0,
      "image": "/__l5e/assets-v1/45f5de51-4e91-4e8a-b6f0-7ba84358f0ef/area-externa-linho-1.jpg",
      "tag": "-20%",
      "offLabel": "55% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "kit-4-almofadas-boucle-cinza",
      "title": "Kit 4 Almofadas Tecido Bouclé Cinza 45x45cm",
      "price": 299.0,
      "originalPrice": 1107.41,
      "image": "/__l5e/assets-v1/e70d372c-3e10-445f-8214-4b89a5db5a50/kit4-almofadas-1.webp",
      "tag": "-20%",
      "offLabel": "70% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "blindagem-impermeabilizante",
      "title": "Blindagem Impermeabilizante para Tecidos",
      "price": 485.19,
      "originalPrice": 599.0,
      "image": "/__l5e/assets-v1/9faff0e3-3f94-4735-8c90-4d2ac397402b/blindagem-1.webp",
      "tag": "-20%",
      "offLabel": "19% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    }
  ]
};

export const orderBumps: OrderBump[] = [
  {
    "id": "kit-4-almofadas-boucle-cinza",
    "title": "Kit 4 Almofadas Tecido Bouclé 45x45cm",
    "price": 29.9,
    "originalPrice": 299.0,
    "image": "/__l5e/assets-v1/e70d372c-3e10-445f-8214-4b89a5db5a50/kit4-almofadas-1.webp"
  },
  {
    "id": "chaise-apoio-de-pe-bloom",
    "title": "[Combo⚡] Chaise / Apoio de pé Bloom Bouclé",
    "price": 59.9,
    "originalPrice": 489.0,
    "image": "/__l5e/assets-v1/3650bf21-eed5-45e2-ada6-f68eca92a1d1/chaise-cinza-1.webp"
  },
  {
    "id": "blindagem-impermeabilizante",
    "title": "Blindagem Impermeabilizante (protege o tecido)",
    "price": 24.9,
    "originalPrice": 199.0,
    "image": "/__l5e/assets-v1/9faff0e3-3f94-4735-8c90-4d2ac397402b/blindagem-1.webp"
  }
];

/** Combos mostrados na página do produto; a adição real acontece no checkout. */
export const combos: ComboOption[] = [
  {
    "id": "so-o-sofa",
    "title": "Só o Sofá Cama Bloom",
    "subtitle": "O mais escolhido",
    "price": 197.0,
    "originalPrice": 3180.55,
    "image": "/__l5e/assets-v1/2cd1000e-e09c-46ed-b98f-ab54a92cbd3a/bloom-cinza-1.jpg"
  },
  {
    "id": "sofa-apoio",
    "title": "Sofá + Apoio de pé (chaise)",
    "subtitle": "Vira canto em L",
    "price": 256.9,
    "originalPrice": 3669.55,
    "image": "/__l5e/assets-v1/3650bf21-eed5-45e2-ada6-f68eca92a1d1/chaise-cinza-1.webp"
  },
  {
    "id": "sofa-poltrona",
    "title": "Sofá + Poltrona Bloom",
    "subtitle": "Sala completa",
    "price": 316.9,
    "originalPrice": 4896.59,
    "image": "/__l5e/assets-v1/42ffc7b2-5df9-448f-8ebe-04e21461a235/sofa-poltrona-cinza-1.webp"
  }
];

