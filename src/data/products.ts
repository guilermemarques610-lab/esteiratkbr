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

export const currency = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const product: Product = {
  "id": "19517",
  "title": "Kit Completo Antioleosidade - Limpador Antioleosidade + Ácido Salicilico + Ácido Mandélico + Calming Cream + Protetor Solar",
  "images": [
    "/__l5e/assets-v1/5689b401-9b43-4ae5-a12a-4efe0d88524e/produto_6a603a19db2556.22731972.webp",
    "/__l5e/assets-v1/82b44e91-48b0-46a6-a1a1-403dfaeea011/produto_6a6055ceb86f57.52628276.webp",
    "/__l5e/assets-v1/93ef5d76-2e7f-49de-bcbb-fb0c65139ef8/produto_6a6055ceb87557.94003988.webp",
    "/__l5e/assets-v1/702f29a6-03da-4029-81ad-e0e7cd609663/produto_6a6055ceb87908.85751226.webp",
    "/__l5e/assets-v1/bcd3d3da-517f-43bf-8edc-a3e59544f070/produto_6a6055ceb87b35.25094577.webp"
  ],
  "discountPercent": 70,
  "price": 64.9,
  "originalPrice": 371.63,
  "couponText": "Desconto de 25%, máximo de R$ 15",
  "bonusText": "Economize 8% com bônus",
  "rating": 5.0,
  "ratingCount": 13,
  "soldCount": 3141,
  "deliveryDate": "22/09",
  "shippingFee": 20.9,
  "freeShipping": true,
  "variations": [
    {
      "name": "Kit Completo Antioleosidade",
      "image": "/__l5e/assets-v1/10691430-4fdf-4f64-9593-302b1c9585bc/kit_completo_antioleosidade_6a605600b443a8.15840467.webp"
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
      "name": "Goxtosa Consumista",
      "video": "/__l5e/assets-v1/6a95a0bc-a384-41d8-b8eb-a1376569ebe2/video_6a60572778b082.71519839.mp4",
      "avatar": "/__l5e/assets-v1/00d9de6e-77e9-44fb-8ca4-8b68829c425c/vcv_avatar_6a6058cb76a303.95509829.jpeg",
      "thumb": "/__l5e/assets-v1/79281dc4-08a6-4cd5-b1a2-f49c03c98fa6/video_6a60572778b082.71519839.jpg"
    },
    {
      "name": "By.marianam",
      "video": "/__l5e/assets-v1/9dad9e8f-fc17-46a7-84ba-a1a58f67591f/video_6a60572778b893.22686018.mp4",
      "avatar": "/__l5e/assets-v1/4c2f1dc9-0247-40c1-b9b9-6e8d5c0f04f3/vcv_avatar_6a6058f9c4a7b7.24044137.jpeg",
      "thumb": "/__l5e/assets-v1/d564c641-d3a6-494b-953f-fdc3072dea1f/video_6a60572778b893.22686018.jpg"
    },
    {
      "name": "Wallessa Gabriela",
      "video": "/__l5e/assets-v1/456c96fe-1ef7-4727-8944-c368cded838f/video_6a60572778bd20.58037512.mp4",
      "avatar": "/__l5e/assets-v1/d9063233-add1-4ced-a3e3-d102e33d341d/vcv_avatar_6a6058c2e0ff56.62594463.jpeg",
      "thumb": "/__l5e/assets-v1/9800a96e-2ba3-419f-b7cd-732c416de2dc/video_6a60572778bd20.58037512.jpg"
    },
    {
      "name": "Top Ofertas",
      "video": "/__l5e/assets-v1/0c38c616-4c0e-469b-b93f-8e56b3dac504/video_6a60572778bfb4.45289724.mp4",
      "avatar": "/__l5e/assets-v1/eed31399-8837-46b0-ac09-729adb8a4d45/vcv_avatar_6a6058e39eecd4.89679306.jpeg",
      "thumb": "/__l5e/assets-v1/2715ef73-ad64-4661-b0a6-d4f70a5a919b/video_6a60572778bfb4.45289724.jpg"
    },
    {
      "name": "Leticia Nunes",
      "video": "/__l5e/assets-v1/f3e037be-9432-4b31-8d7a-d3774d90bb2d/video_6a60572778c250.27514522.mp4",
      "avatar": "/__l5e/assets-v1/88c79a13-917a-428d-bb47-7b0a3b72a3a7/vcv_avatar_6a605907c21c97.18674371.jpg",
      "thumb": "/__l5e/assets-v1/ecb3a750-d944-41ad-8252-ca01472dd52b/video_6a60572778c250.27514522.jpg"
    },
    {
      "name": "Top Ofertas",
      "video": "/__l5e/assets-v1/91c732b8-d610-4774-8267-4cfb9d4dcff6/video_6a60572778c4d0.12794545.mp4",
      "avatar": "/__l5e/assets-v1/98ea2839-32b5-4805-ac78-ac355534759d/vcv_avatar_6a6058eb480496.79408137.jpeg",
      "thumb": "/__l5e/assets-v1/2263c8c3-2ce2-40c9-825e-7695f1731ab0/video_6a60572778c4d0.12794545.jpg"
    },
    {
      "name": "Goxtosa Consumista",
      "video": "/__l5e/assets-v1/50b7d432-6beb-4224-b288-fa1816496b0b/video_6a60572778c6e7.90170792.mp4",
      "avatar": "/__l5e/assets-v1/dacd374b-4c3b-4ad8-a995-82624d5090c6/vcv_avatar_6a6058d08fe334.66659063.jpeg",
      "thumb": "/__l5e/assets-v1/4ed6d0f9-ae91-4e6f-ada9-efcf5899f4ee/video_6a60572778c6e7.90170792.jpg"
    }
  ],
  "reviewsTotal": 207,
  "reviewsAverage": 4.7,
  "reviewsWithMedia": "2,5 mil",
  "reviewsBreakdown": [
    {
      "stars": 5,
      "count": "12,3 mil"
    },
    {
      "stars": 4,
      "count": "857"
    }
  ],
  "reviews": [
    {
      "name": "fe****a",
      "date": "2026-07-22 02:49:04",
      "stars": 5,
      "text": "Tipo de pele: Meu tipo de pele é oleoso Então, vou começar a testar os produtos e ver como ele se comporta na minha Pele, Eu não consegui Colocar fotos do meu rosto pra mostrar como está, Mas eu volto pra contar! E gente chegou em apenas três dias. Foi muito rápido.. Muito rápido mesmo, vale a pena!!",
      "avatar": "/__l5e/assets-v1/11097fa0-66c6-4f35-bbba-b0ab91214c3e/comentario_perfil_6a6059d0ba4d81.95916444.jpg",
      "avatarColor": "oklch(0.7 0.14 350)",
      "photos": [
        "",
        "",
        "",
        "",
        ""
      ]
    },
    {
      "name": "ju***a",
      "date": "2026-07-22 02:50:31",
      "stars": 5,
      "text": "Amei, peguei em uma promoção maravilhosa, chegou super rápido ❤️",
      "avatar": "/__l5e/assets-v1/e76af5a1-4e91-4915-a4c4-01c63c888683/comentario_perfil_6a605a27db2d55.92151925.png",
      "avatarColor": "oklch(0.7 0.14 300)",
      "photos": [
        "",
        "",
        "",
        ""
      ]
    },
    {
      "name": "A**e B**a",
      "date": "2026-07-22 02:51:27",
      "stars": 5,
      "text": "Chegou super rápido! Só achei pouca a proteção para os produtos como está na foto A caixa do hidratante veio danificada e até parece que foi usado e tem pouco produto. Mas tirando isso veio tudo certinho e estou bem feliz com minhas compras e voltarei para comprar mais!!!",
      "avatar": "/__l5e/assets-v1/ef9dbab2-7862-46ce-958f-7b366fd74d72/comentario_perfil_6a605a5f0b2c00.98886859.jpg",
      "avatarColor": "oklch(0.7 0.14 250)",
      "photos": [
        "",
        "",
        ""
      ]
    },
    {
      "name": "e**",
      "date": "2026-07-22 02:54:51",
      "stars": 5,
      "text": "Aí na foto ele está junto com mais algumas coisas q ganhei no dia do meu aniversário, mas muito bons todos os produtos recomendo!",
      "avatar": "/__l5e/assets-v1/00155b0e-22aa-4273-b481-cf7a0302e2fd/comentario_perfil_6a605b2b24a060.49386879.jpg",
      "avatarColor": "oklch(0.7 0.14 200)",
      "photos": [
        "",
        "",
        ""
      ]
    },
    {
      "name": "is**a",
      "date": "2026-07-22 02:55:36",
      "stars": 5,
      "text": "Vamos ver se vai trazer melhorias para meu rosto, eu espero que sim de verdade. Porque essa marca só ouvi elogios.",
      "avatar": "/__l5e/assets-v1/b0bc63de-2e24-4cc1-b134-6f052db9e3a7/comentario_perfil_6a605b72b50854.13567937.jpeg",
      "avatarColor": "oklch(0.7 0.14 160)",
      "photos": [
        "",
        "",
        ""
      ]
    },
    {
      "name": "A**✨",
      "date": "2026-07-22 02:57:30",
      "stars": 5,
      "text": "Gostei bastante estou fazendo tratamento facial minha pele já deu uma melhorada",
      "avatar": "/__l5e/assets-v1/64504a56-3590-4794-ae24-35d1b66a3d2c/comentario_perfil_6a605bf609f638.37155397.jpg",
      "avatarColor": "oklch(0.7 0.14 120)",
      "photos": [
        "",
        "",
        "",
        "",
        ""
      ]
    },
    {
      "name": "s**_",
      "date": "2026-07-22 02:59:12",
      "stars": 5,
      "text": "O kit completo venho certinho qualidade maravilhos",
      "avatar": "/__l5e/assets-v1/f2e4847b-bdf7-4128-bee6-a6c31f564036/comentario_perfil_6a605c3054c228.96256613.jpg",
      "avatarColor": "oklch(0.7 0.14 80)",
      "photos": [
        "",
        ""
      ]
    },
    {
      "name": "K**n",
      "date": "2026-07-22 02:59:48",
      "stars": 5,
      "text": "Amei, chegou super rapidinho comprei na promoção, produtos maravilhos bem embalados...🥰",
      "avatar": "/__l5e/assets-v1/e8184eec-f0cb-4cfa-abc2-894947509e5c/comentario_perfil_6a605c54edac35.31431831.jpg",
      "avatarColor": "oklch(0.7 0.14 40)",
      "photos": [
        "",
        "",
        "",
        ""
      ]
    },
    {
      "name": "T**a P**s",
      "date": "2026-07-22 03:00:45",
      "stars": 5,
      "text": "Entrega super rápida, amei os produtos, são pequeno mas cabem em qualquer lugar",
      "avatar": "/__l5e/assets-v1/07be9ded-c04c-4f96-b7a1-e02096d58785/comentario_perfil_6a605c8dbfce78.13062240.jpg",
      "avatarColor": "oklch(0.7 0.14 20)",
      "photos": [
        "",
        "",
        "",
        ""
      ]
    },
    {
      "name": "N**a D**e",
      "date": "2026-07-22 03:01:33",
      "stars": 5,
      "text": "Muito bom amei muito! Comprem sem medo, vou comprar de novo",
      "avatar": "/__l5e/assets-v1/57be3a6a-e8a2-42d5-b4b6-7c4816a9f2be/comentario_perfil_6a605cbddd8337.55383823.jpg",
      "avatarColor": "oklch(0.7 0.14 340)",
      "photos": [
        "",
        ""
      ]
    },
    {
      "name": "n**a d** l**ê",
      "date": "2026-07-22 03:02:14",
      "stars": 5,
      "text": "Eu ainda não usei,mas gostei muito, vieram bem embalados pode. O hidratante veio com a caixinha aberta um pouco amassada mas fora isso adorei",
      "avatar": "/__l5e/assets-v1/8cc8675b-d491-4d33-b589-9688e55549a6/comentario_perfil_6a605ce6ce21f1.80053517.jpg",
      "avatarColor": "oklch(0.7 0.14 290)",
      "photos": [
        "",
        "",
        "",
        ""
      ]
    },
    {
      "name": "D**a G**s",
      "date": "2026-07-22 03:03:20",
      "stars": 5,
      "text": "Chegou super rápido, são meus primeiros produtos da marca,so deu pra comprar nessa promoção de 59,90 kkkkkkkkk",
      "avatar": "/__l5e/assets-v1/929ae59d-abac-4b21-8f86-1e09718795d0/comentario_perfil_6a605d288c3c58.40893997.jpg",
      "avatarColor": "oklch(0.7 0.14 230)",
      "photos": [
        "",
        "",
        "",
        ""
      ]
    },
    {
      "name": "B**s",
      "date": "2026-07-22 03:04:43",
      "stars": 5,
      "text": "promoção Maravilhosa,e o kit é perfeito uma semana já mudou minha pele Tipo de pele: Mista, oleosa no nariz e testa",
      "avatar": "/__l5e/assets-v1/00e9fddc-7768-4fcf-ad0b-cd9c0338a452/comentario_perfil_6a605d7b864a51.69711560.jpg",
      "avatarColor": "oklch(0.7 0.14 180)",
      "photos": [
        "",
        "",
        "",
        "",
        "",
        ""
      ]
    }
  ],
  "store": {
    "name": "Minha Loja Oficial",
    "storeReviews": "13,9 mil",
    "soldCount": "15705",
    "responseRate": "94%",
    "onTimeRate": "95%",
    "avatarColor": "oklch(0.588 0.233 12.18)"
  },
  "moreFromStore": [
    {
      "id": "kit-rotina-pele-oleosa-creamy-gel-de-lim",
      "title": "Kit Rotina Pele Oleosa Creamy - Gel de Limpeza, Tônico Antioleosidade Ácido Salicílico, Gel Creme Hidratante Calmante Calming Cream e Protetor Solar FPS 60",
      "price": 228.0,
      "originalPrice": 292.81,
      "image": "/__l5e/assets-v1/5b1dc013-74fc-47d5-89cf-315da9bb2858/produto_6a60603db65b34.52604187.webp",
      "tag": "-20%",
      "offLabel": "22% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "kit-antioleosidade-limpador-fiacial-gel",
      "title": "Kit Antioleosidade - Limpador Fiacial, Gel Creme Hidratante Facil Calming Cream, Protetor Solar FPS 60",
      "price": 162.0,
      "originalPrice": 180.18,
      "image": "/__l5e/assets-v1/1f098c5d-cd17-4a36-b3aa-8e661310fb3c/produto_6a60615c7915f6.53500136.webp",
      "tag": "-20%",
      "offLabel": "10% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "duo-antiacne-hidrata-controla",
      "title": "Duo Antiacne - Hidrata & Controla",
      "price": 162.0,
      "originalPrice": 180.18,
      "image": "/__l5e/assets-v1/9372bc0f-3193-4414-94ef-7366f6576d44/produto_6a60665da270e3.86557768.png",
      "tag": "-20%",
      "offLabel": "10% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "duo-para-poros-cido-glic-lico-cido-mand",
      "title": "Duo para Poros - Ácido Glicólico + Ácido Mandélico",
      "price": 135.98,
      "originalPrice": 168.4,
      "image": "/__l5e/assets-v1/d35ce8fc-8f3b-4476-bcac-9ed37d81a973/produto_6a6066c6ecdf31.44509516.webp",
      "tag": "-20%",
      "offLabel": "19% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    }
  ],
  "description": [
    "O combo Antiacne para peles oleosas ou mistas conta com 5 fórmulas inteligentes que agem em sinergia para reduzir a formação de cravos e espinhas, melhorar a aparência dos poros e controlar a oleosidade.",
    "Limpeza da pele: O Gel de limpeza deve ser usado na rotina diurna e noturna. Aplique 1 pump sobre a pele úmida e massageie até obter uma espuma leve, enxaguando em seguida.",
    "Tonificação: O Ácido Salicílico pode ser usado de dia e à noite. Logo após a limpeza, aplique de 5 a 10 gotas do produto sobre a pele do rosto, pescoço e/ou colo, se desejar. Espalhe com as mãos.",
    "Hidratação: O Sérum Hidratante pode ser usado na rotina diurna e noturna. Aplique sobre a pele seca sempre que desejar, espalhando até a absorção completa",
    "Proteção: O Protetor Solar Watery Lotion é de uso diurno. Agite o produto e aplique abundantemente antes da exposição ao sol sobre a pele seca. Reaplique após sudorese intensa, nadar ou banhar-se, secar-se com toalha e durante a exposição ao sol. Se a quantidade aplicada não for adequada, o nível de proteção será significativamente reduzido. É necessária a reaplicação do produto para manter a sua efetividade.",
    "Tratamento profundo: O Ácido Mandélico é de uso noturno. Aplique sobre a pele seca e preferencialmente hidratada, evitando a região dos olhos, os cantos do nariz e da boca. Espalhe 1 ou 2 pumps sobre a pele do rosto, pescoço e/ou do colo, se desejar. No início do uso, recomenda-se usar em noites alternadas até que a pele não apresente nenhum sinal de irritação"
  ],
  "specs": [
    {
      "label": "Tipo de pele",
      "value": "Oleosa e mista"
    },
    {
      "label": "Conteúdo",
      "value": "5 itens"
    },
    {
      "label": "Validade",
      "value": "24 meses"
    },
    {
      "label": "Registro",
      "value": "Produto regularizado"
    }
  ],
  "differentials": [
    "Fórmulas dermatologicamente testadas",
    "Sem fragrância agressiva",
    "Não comedogênico"
  ],
  "warranty": [
    "Garantia de satisfação",
    "Devolução gratuita em 30 dias"
  ],
  "recommendations": [
    {
      "id": "kit-rotina-pele-oleosa-creamy-gel-de-lim",
      "title": "Kit Rotina Pele Oleosa Creamy - Gel de Limpeza, Tônico Antioleosidade Ácido Salicílico, Gel Creme Hidratante Calmante Calming Cream e Protetor Solar FPS 60",
      "price": 228.0,
      "originalPrice": 292.81,
      "image": "/__l5e/assets-v1/5b1dc013-74fc-47d5-89cf-315da9bb2858/produto_6a60603db65b34.52604187.webp",
      "tag": "-20%",
      "offLabel": "22% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "kit-antioleosidade-limpador-fiacial-gel",
      "title": "Kit Antioleosidade - Limpador Fiacial, Gel Creme Hidratante Facil Calming Cream, Protetor Solar FPS 60",
      "price": 162.0,
      "originalPrice": 180.18,
      "image": "/__l5e/assets-v1/1f098c5d-cd17-4a36-b3aa-8e661310fb3c/produto_6a60615c7915f6.53500136.webp",
      "tag": "-20%",
      "offLabel": "10% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "duo-antiacne-hidrata-controla",
      "title": "Duo Antiacne - Hidrata & Controla",
      "price": 162.0,
      "originalPrice": 180.18,
      "image": "/__l5e/assets-v1/9372bc0f-3193-4414-94ef-7366f6576d44/produto_6a60665da270e3.86557768.png",
      "tag": "-20%",
      "offLabel": "10% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    },
    {
      "id": "duo-para-poros-cido-glic-lico-cido-mand",
      "title": "Duo para Poros - Ácido Glicólico + Ácido Mandélico",
      "price": 135.98,
      "originalPrice": 168.4,
      "image": "/__l5e/assets-v1/d35ce8fc-8f3b-4476-bcac-9ed37d81a973/produto_6a6066c6ecdf31.44509516.webp",
      "tag": "-20%",
      "offLabel": "19% OFF",
      "soldLabel": "5 | 0 vendido(s)"
    }
  ]
};

export const orderBumps: OrderBump[] = [
  {
    "id": "n-cessaire-creamy-skincare",
    "title": "Nécessaire Creamy Skincare",
    "price": 24.9,
    "originalPrice": 60.0,
    "image": "/__l5e/assets-v1/5241a59e-aa6e-4446-b6b4-c7e0336417ee/produto_6a9c4957834438.98526269.png"
  },
  {
    "id": "ltimas-unidades-creamy-skincare-pore-re",
    "title": "[Últimas Unidades] Creamy Skincare Pore Refiner 70 Pads",
    "price": 23.75,
    "originalPrice": 123.0,
    "image": "/__l5e/assets-v1/1f7faac1-0262-460d-ba69-af2d489a500b/produto_6a9c4ccb68dc01.21400194.webp"
  },
  {
    "id": "extra-duo-para-poros-cido-glic-lico-cid",
    "title": "[Extra⚡] Duo para Poros - Ácido Glicólico + Ácido Mandélico",
    "price": 23.75,
    "originalPrice": 121.0,
    "image": "/__l5e/assets-v1/7b201160-94aa-4354-bec2-d37bab5d82e6/produto_6a9c650d39a183.92118995.webp"
  }
];
