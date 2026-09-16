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
    "/__l5e/assets-v1/8f5e5edb-1c58-45ad-9c0c-a90892fc0691/bloom-cinza-2-opt.webp",
    "/__l5e/assets-v1/3c6e4b66-a1e0-4781-a32c-9e4f8c8e1c2f/bloom-cinza-3-opt.webp",
    "/__l5e/assets-v1/2c5ad797-ea83-4434-9a47-850a96a259ae/bloom-cinza-4-opt.webp",
    "/__l5e/assets-v1/615015d2-8258-4875-8c6c-b042353b99da/bloom-cinza-5-opt.webp",
    "/__l5e/assets-v1/321c48f7-3b95-4a01-bc85-cdc9fc31a140/bloom-cinza-6-opt.webp",
    "/__l5e/assets-v1/50ed102d-7536-427c-a2e5-313388cd637b/bloom-cinza-7-opt.webp",
    "/__l5e/assets-v1/d9185fa8-7e40-47c7-9cce-dd46b2168e56/bloom-cinza-8-opt.webp",
    "/__l5e/assets-v1/afcd5cbc-e937-4d5c-9bcd-20b901f70885/bloom-cinza-9-opt.webp",
    "/__l5e/assets-v1/df9979a9-e741-4831-a446-61dd293287fa/bloom-cinza-10-opt.webp",
    "/__l5e/assets-v1/12992306-57cf-4ff5-8df1-0b8ae95ad19c/bloom-cinza-11-opt.webp"
  ],
  "discountPercent": 76,
  "price": 97.14,
  "originalPrice": 410.14,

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
        "/__l5e/assets-v1/8f5e5edb-1c58-45ad-9c0c-a90892fc0691/bloom-cinza-2-opt.webp",
        "/__l5e/assets-v1/3c6e4b66-a1e0-4781-a32c-9e4f8c8e1c2f/bloom-cinza-3-opt.webp",
        "/__l5e/assets-v1/2c5ad797-ea83-4434-9a47-850a96a259ae/bloom-cinza-4-opt.webp",
        "/__l5e/assets-v1/615015d2-8258-4875-8c6c-b042353b99da/bloom-cinza-5-opt.webp",
        "/__l5e/assets-v1/321c48f7-3b95-4a01-bc85-cdc9fc31a140/bloom-cinza-6-opt.webp",
        "/__l5e/assets-v1/50ed102d-7536-427c-a2e5-313388cd637b/bloom-cinza-7-opt.webp",
        "/__l5e/assets-v1/d9185fa8-7e40-47c7-9cce-dd46b2168e56/bloom-cinza-8-opt.webp",
        "/__l5e/assets-v1/afcd5cbc-e937-4d5c-9bcd-20b901f70885/bloom-cinza-9-opt.webp",
        "/__l5e/assets-v1/df9979a9-e741-4831-a446-61dd293287fa/bloom-cinza-10-opt.webp",
        "/__l5e/assets-v1/12992306-57cf-4ff5-8df1-0b8ae95ad19c/bloom-cinza-11-opt.webp"
      ]
    },
    {
      "name": "Bouclé Linho",
      "image": "/__l5e/assets-v1/2320ddf1-9568-44ab-81fd-826ae5d0ba8e/cor-linho-1.webp",
      "images": [
        "/__l5e/assets-v1/2320ddf1-9568-44ab-81fd-826ae5d0ba8e/cor-linho-1.webp",
        "/__l5e/assets-v1/4eed9f70-e805-4239-b00a-57231e205085/cor-linho-2-opt.webp",
        "/__l5e/assets-v1/c2413b37-74e2-449f-a20d-1cf04fb7dda9/cor-linho-3-opt.webp",
        "/__l5e/assets-v1/59876f37-413b-4eb5-9909-677ef92215cd/cor-linho-4-opt.webp",
        "/__l5e/assets-v1/d95ff676-f507-48c4-bec4-b2d863c28300/cor-linho-5-opt.webp",
        "/__l5e/assets-v1/db0be7dc-329d-42f9-9014-01a68a9a4a8b/cor-linho-6-opt.webp"
      ]
    },
    {
      "name": "Bouclé Verde Musgo",
      "image": "/__l5e/assets-v1/89bc98b9-8b08-42fa-adaf-12ba5bb5d702/cor-verde-musgo-1.webp",
      "images": [
        "/__l5e/assets-v1/89bc98b9-8b08-42fa-adaf-12ba5bb5d702/cor-verde-musgo-1.webp",
        "/__l5e/assets-v1/9bfd82ad-9874-48d3-9b02-63eafbd0c50c/cor-verde-musgo-2-opt.webp",
        "/__l5e/assets-v1/07e7ec3a-0b5f-44f0-9f29-b7ff72230fae/cor-verde-musgo-3-opt.webp",
        "/__l5e/assets-v1/a9e69630-788a-42c4-afa3-89f8d4488e7b/cor-verde-musgo-4-opt.webp",
        "/__l5e/assets-v1/81adb310-f78f-4e64-9524-84e429366464/cor-verde-musgo-5-opt.webp",
        "/__l5e/assets-v1/71c43c1e-ac6c-4847-b8a9-9a816b5e347f/cor-verde-musgo-6-opt.webp"
      ]
    },
    {
      "name": "Bouclé Azul Marinho",
      "image": "/__l5e/assets-v1/1f1caba1-a1e3-408c-ad38-7c8cfac05a1f/cor-azul-marinho-1.webp",
      "images": [
        "/__l5e/assets-v1/1f1caba1-a1e3-408c-ad38-7c8cfac05a1f/cor-azul-marinho-1.webp",
        "/__l5e/assets-v1/b6c94a52-6670-44b4-87a6-b83bcb9cfcbe/cor-azul-marinho-2-opt.webp",
        "/__l5e/assets-v1/920fcd8e-9e36-4b38-a3f8-6a52c9793445/cor-azul-marinho-3-opt.webp",
        "/__l5e/assets-v1/1261b0fc-0ea8-4ea6-a87f-e8ca04247a81/cor-azul-marinho-4-opt.webp",
        "/__l5e/assets-v1/c0782c7e-c393-4828-b6b0-6a1ef7079960/cor-azul-marinho-5-opt.webp",
        "/__l5e/assets-v1/1db0ba71-39f5-4885-9215-0f5ff0c6406b/cor-azul-marinho-6-opt.webp"
      ]
    },
    {
      "name": "Bouclé Marrom",
      "image": "/__l5e/assets-v1/cec515fd-6c91-459c-b047-38a21c1b3897/cor-marrom-1-opt.webp",
      "images": [
        "/__l5e/assets-v1/cec515fd-6c91-459c-b047-38a21c1b3897/cor-marrom-1-opt.webp",
        "/__l5e/assets-v1/ccdeb89f-e1c0-493c-9054-955c71fdb0ca/cor-marrom-2-opt.webp",
        "/__l5e/assets-v1/da412c8b-e599-49ad-a8b2-88f5fba01209/cor-marrom-3-opt.webp",
        "/__l5e/assets-v1/f1b1b4cc-ff80-4dcc-85f0-76ed287512a4/cor-marrom-4-opt.webp",
        "/__l5e/assets-v1/ab215385-2ba9-4484-96d9-e4ca67b11dac/cor-marrom-5-opt.webp",
        "/__l5e/assets-v1/4a71b786-d038-45cd-bc7c-84db65aa1ff7/cor-marrom-6-opt.webp"
      ]
    },
    {
      "name": "Bouclé Laranja",
      "image": "/__l5e/assets-v1/a4698431-89fe-46a7-bd66-40516de1d602/cor-laranja-1-opt.webp",
      "images": [
        "/__l5e/assets-v1/a4698431-89fe-46a7-bd66-40516de1d602/cor-laranja-1-opt.webp",
        "/__l5e/assets-v1/73f3f390-44ce-4ee5-94c5-a159b98edd81/cor-laranja-2-opt.webp",
        "/__l5e/assets-v1/da3e0ccd-62c9-4836-a2b4-758fac64316f/cor-laranja-3-opt.webp",
        "/__l5e/assets-v1/e47d5186-eb22-4221-bef5-b042da6bfe89/cor-laranja-4-opt.webp",
        "/__l5e/assets-v1/84c83513-dac1-4174-bf04-3238fb51bfa7/cor-laranja-5-opt.webp",
        "/__l5e/assets-v1/5fbb1f19-c47b-4b3d-b88c-56461f2426fc/cor-laranja-6-opt.webp"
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
      "video": "/__l5e/assets-v1/0d246275-1cf2-4bcd-aa91-2318ac817e38/video-v1-opt.mp4",
      "avatar": "/__l5e/assets-v1/f9500e38-cf19-47b6-94e5-0d2387baa263/thumb-v1.jpg",
      "thumb": "/__l5e/assets-v1/f9500e38-cf19-47b6-94e5-0d2387baa263/thumb-v1.jpg"
    },
    {
      "name": "Casa da Rafa",
      "video": "/__l5e/assets-v1/501b3b15-4bc8-41e8-958d-b6644c63a4a9/video-v2-opt.mp4",
      "avatar": "/__l5e/assets-v1/fe2b2585-82b9-4322-805e-9983dc5eee5f/thumb-v2.jpg",
      "thumb": "/__l5e/assets-v1/fe2b2585-82b9-4322-805e-9983dc5eee5f/thumb-v2.jpg"
    },
    {
      "name": "Bia Monteiro",
      "video": "/__l5e/assets-v1/30c4e913-7145-4519-8a11-aaa347a10be5/video-v3-opt.mp4",
      "avatar": "/__l5e/assets-v1/e31f90c9-e0f3-437d-ae65-4cd1ba89e8b5/thumb-v3.jpg",
      "thumb": "/__l5e/assets-v1/e31f90c9-e0f3-437d-ae65-4cd1ba89e8b5/thumb-v3.jpg"
    },
    {
      "name": "Lar da Nay",
      "video": "/__l5e/assets-v1/3edd4e58-25bd-4d1f-9062-1846b4daf12c/video-v4-opt.mp4",
      "avatar": "/__l5e/assets-v1/6ff63017-2114-4632-8087-4b2772228941/thumb-v4-opt.webp",
      "thumb": "/__l5e/assets-v1/6ff63017-2114-4632-8087-4b2772228941/thumb-v4-opt.webp"
    },
    {
      "name": "Deco com Léo",
      "video": "/__l5e/assets-v1/99e694ff-5e74-4c54-b6c5-366d25242c1c/video-v5-opt.mp4",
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
      "name": "mari****am",
      "date": "2026-08-22 18:17",
      "stars": 5,
      "text": "Conforme você muda a peça, os apoios saem com facilidade. O sofá ficou lindo na sala e é bem espaçoso.",
      "avatar": "/__l5e/assets-v1/0522d928-d13b-4ac3-a64d-fbb8f56006d4/br-11134103-820lj-mrs992z1ophjec.webp",
      "avatarColor": "oklch(0.7 0.14 350)",
      "photos": [
        "/__l5e/assets-v1/0522d928-d13b-4ac3-a64d-fbb8f56006d4/br-11134103-820lj-mrs992z1ophjec.webp",
        "/__l5e/assets-v1/67e366b8-2a07-49f8-84c7-efac6c46dcc1/br-11134103-820m8-mrs992z1rimfea.webp"
      ]
    },
    {
      "name": "jh****r",
      "date": "2026-08-03 10:10",
      "stars": 5,
      "text": "O sofá-cama é firme, bem durinho, mas não é desconfortável. Conforme abre, fica bem espaçoso. Recomendo.",
      "avatar": "/__l5e/assets-v1/e11ed04b-6d87-4ec3-9a89-51531ebf9e31/br-11134103-820lo-mrfxlsqzbq4m8c-opt.webp",
      "avatarColor": "oklch(0.7 0.14 300)",
      "photos": [
        "/__l5e/assets-v1/e11ed04b-6d87-4ec3-9a89-51531ebf9e31/br-11134103-820lo-mrfxlsqzbq4m8c-opt.webp",
        "/__l5e/assets-v1/5576a8e9-3796-49c8-95a8-372a7e36e8d3/br-11134103-820lt-mrfxlsr65jif38.webp"
      ]
    },
    {
      "name": "mda_silv***",
      "date": "2026-08-02 18:31",
      "stars": 5,
      "text": "Era para uma emergência em nossa casa e não parecia que seria tão confortável. Amei, ficou lindo e aconchegante na sala.",
      "avatar": "/__l5e/assets-v1/f86b818f-4731-4147-87c5-3cb537d3fa72/br-11134103-820lj-mol6cda4wpa815-opt.webp",
      "avatarColor": "oklch(0.7 0.14 250)",
      "photos": [
        "/__l5e/assets-v1/f86b818f-4731-4147-87c5-3cb537d3fa72/br-11134103-820lj-mol6cda4wpa815-opt.webp"
      ]
    },
    {
      "name": "gr***g",
      "date": "2026-07-15 10:17",
      "stars": 5,
      "text": "Ele é muito confortável, é grande, bem bonito e fácil de montar. A cor é linda e o sofá chegou bem embalado.",
      "avatar": "/__l5e/assets-v1/0c3e92da-d383-4c04-b121-2356425834a4/br-11134103-820lj-mqfd4ox1jabl80.webp",
      "avatarColor": "oklch(0.7 0.14 200)",
      "photos": [
        "/__l5e/assets-v1/1cc573ff-a3ab-49fb-9ec1-933db170463e/br-11134103-820lo-mqfd4ox6vqww51.webp",
        "/__l5e/assets-v1/0c3e92da-d383-4c04-b121-2356425834a4/br-11134103-820lj-mqfd4ox1jabl80.webp",
        "/__l5e/assets-v1/9de721a3-492d-4e3b-bd38-f12d97af377f/br-11134103-820mb-mqfd4ox4nnr74a.webp"
      ]
    },
    {
      "name": "j***e",
      "date": "2026-08-19 15:17",
      "stars": 5,
      "text": "Ele chegou e as partes estavam confortáveis. Ficou um pouco mais firme que eu esperava, mas ainda assim é confortável.",
      "avatar": "/__l5e/assets-v1/9555233e-53e0-4211-be80-ad6661a90804/br-11134103-820m2-mrtcwthvnmdi71.webp",
      "avatarColor": "oklch(0.7 0.14 160)",
      "photos": [
        "/__l5e/assets-v1/9555233e-53e0-4211-be80-ad6661a90804/br-11134103-820m2-mrtcwthvnmdi71.webp"
      ]
    },
    {
      "name": "A**✨",
      "date": "2026-09-15 05:25:14",
      "stars": 5,
      "text": "Qualidade muito acima do que eu esperava por esse valor. Montagem por fivela, encaixa e pronto. Recomendo demais.",
      "avatar": "",
      "avatarColor": "oklch(0.7 0.14 120)",
      "photos": []
    },
    {
      "name": "s**_",
      "date": "2026-09-10 06:26:14",
      "stars": 5,
      "text": "Sofá cama perfeito, veio sem nenhum defeito, bem embalado dentro da caixa. Entrega rápida pro interior.",
      "avatar": "",
      "avatarColor": "oklch(0.7 0.14 80)",
      "photos": []
    },
    {
      "name": "K**n",
      "date": "2026-09-11 07:27:14",
      "stars": 5,
      "text": "Chegou super rapidinho, comprei na promoção. Bouclê fofinho, cor linho igual da foto, sem surpresa.",
      "avatar": "",
      "avatarColor": "oklch(0.7 0.14 40)",
      "photos": []
    },
    {
      "name": "T**a P**s",
      "date": "2026-09-12 08:28:14",
      "stars": 4,
      "text": "Entrega rápida e produto ótimo. Tirei uma estrela só porque a caixa veio um pouco amassada, mas o sofá está perfeito.",
      "avatar": "",
      "avatarColor": "oklch(0.7 0.14 20)",
      "photos": []
    },
    {
      "name": "N**a D**e",
      "date": "2026-09-13 00:29:14",
      "stars": 5,
      "text": "Muito bom, comprem sem medo. Já é o segundo que compro, um pra sala e um pro escritório.",
      "avatar": "",
      "avatarColor": "oklch(0.7 0.14 340)",
      "photos": []
    },
    {
      "name": "n**a d** l**ê",
      "date": "2026-09-14 01:30:14",
      "stars": 5,
      "text": "Montagem realmente sem ferramenta, minha filha de 12 anos ajudou. Ficou firme, não balança.",
      "avatar": "",
      "avatarColor": "oklch(0.7 0.14 290)",
      "photos": []
    },
    {
      "name": "D**a G**s",
      "date": "2026-09-15 02:31:14",
      "stars": 5,
      "text": "Só deu pra comprar nessa promoção kkkk e valeu cada centavo. Espuma de alta densidade mesmo, não murcha.",
      "avatar": "",
      "avatarColor": "oklch(0.7 0.14 230)",
      "photos": []
    },
    {
      "name": "B**s",
      "date": "2026-09-10 03:32:14",
      "stars": 5,
      "text": "Uso todo dia como cama há 2 meses e continua igual do primeiro dia. Pet friendly de verdade, tenho 2 cachorros.",
      "avatar": "",
      "avatarColor": "oklch(0.7 0.14 180)",
      "photos": []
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
      "image": "/__l5e/assets-v1/39ee2907-d3ae-4066-ae24-534a9d9d5ae0/poltrona-cinza-1-opt.webp",
      "tag": "-20%",
      "offLabel": "14% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "chaise-apoio-de-pe-bloom-cinza",
      "title": "Chaise / Apoio de pé Sofá Cama Bloom Tecido Bouclé Cinza",
      "price": 1285.38,
      "originalPrice": 1469.13,
      "image": "/__l5e/assets-v1/db1faf91-cb1c-4d56-a285-f9a89c2fcd1f/chaise-cinza-1-opt.webp",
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
      "image": "/__l5e/assets-v1/dad3b858-a83b-417b-96ab-6b83b50d097c/area-externa-linho-1-opt.webp",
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
      "image": "/__l5e/assets-v1/dad3b858-a83b-417b-96ab-6b83b50d097c/area-externa-linho-1-opt.webp",
      "tag": "-20%",
      "offLabel": "55% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "kit-4-almofadas-boucle-cinza",
      "title": "Kit 4 Almofadas Tecido Bouclé Cinza 45x45cm",
      "price": 299.0,
      "originalPrice": 1107.41,
      "image": "/__l5e/assets-v1/2bc25cb0-4081-4f5d-b9e9-a0eb337938eb/kit4-almofadas-1-opt.webp",
      "tag": "-20%",
      "offLabel": "70% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "blindagem-impermeabilizante",
      "title": "Blindagem Impermeabilizante para Tecidos",
      "price": 485.19,
      "originalPrice": 599.0,
      "image": "/__l5e/assets-v1/4b4488fd-375d-4a0e-b04d-7df9cffcce96/blindagem-1-opt.webp",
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
    "image": "/__l5e/assets-v1/2bc25cb0-4081-4f5d-b9e9-a0eb337938eb/kit4-almofadas-1-opt.webp"
  },
  {
    "id": "chaise-apoio-de-pe-bloom",
    "title": "[Combo⚡] Chaise / Apoio de pé Bloom Bouclé",
    "price": 59.9,
    "originalPrice": 489.0,
    "image": "/__l5e/assets-v1/db1faf91-cb1c-4d56-a285-f9a89c2fcd1f/chaise-cinza-1-opt.webp"
  },
  {
    "id": "blindagem-impermeabilizante",
    "title": "Blindagem Impermeabilizante (protege o tecido)",
    "price": 24.9,
    "originalPrice": 199.0,
    "image": "/__l5e/assets-v1/4b4488fd-375d-4a0e-b04d-7df9cffcce96/blindagem-1-opt.webp"
  }
];

/** Combos mostrados na página do produto; a adição real acontece no checkout. */
export const combos: ComboOption[] = [
  {
    "id": "so-o-sofa",
    "title": "Só o Sofá Cama Bloom",
    "subtitle": "O mais escolhido",
    "price": 97.14,
    "originalPrice": 410.14,
    "image": "/__l5e/assets-v1/2cd1000e-e09c-46ed-b98f-ab54a92cbd3a/bloom-cinza-1.jpg"
  },
  {
    "id": "sofa-apoio",
    "title": "Sofá + Apoio de pé (chaise)",
    "subtitle": "Vira canto em L",
    "price": 167.0,
    "originalPrice": 899.14,
    "image": "/__l5e/assets-v1/db1faf91-cb1c-4d56-a285-f9a89c2fcd1f/chaise-cinza-1-opt.webp"
  },
  {
    "id": "sofa-poltrona",
    "title": "Sofá + Poltrona Bloom",
    "subtitle": "Sala completa",
    "price": 214.0,
    "originalPrice": 2126.18,
    "image": "/__l5e/assets-v1/fe140b34-fccc-41d5-b521-38b3039856af/sofa-poltrona-cinza-1-opt.webp"
  }

];

