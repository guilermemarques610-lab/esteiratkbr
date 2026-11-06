import { createFileRoute } from "@tanstack/react-router";
import { DOWNSELL_BOX_ID, UPSELL_OFFER_ID } from "@/data/products";
import { OfferPage } from "@/components/store/OfferPage";

export const Route = createFileRoute("/upsell2")({
  head: () => ({
    meta: [
      { title: "Oferta exclusiva para seu treino | Lar Achadinhos" },
      { name: "description", content: "JBL PartyBox Stage 320 em uma oferta única para quem está montando o treino em casa." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Oferta exclusiva: treine com som de verdade" },
      { property: "og:description", content: "JBL PartyBox Stage 320 com preço especial que só aparece agora." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <OfferPage
      offerId={UPSELL_OFFER_ID}
      eventName="Upsell2"
      minutes={10}
      topBar="⚠️ Não feche esta página — oferta única expira em"
      badge="Seu pedido está garantido ✓"
      title={<>Espere! Seu treino merece uma <span className="text-brand">trilha sonora</span> 🎧</>}
      pitch="Quem treina com música corre mais e desiste menos. Por isso liberamos uma oferta que só aparece agora, para quem está montando a academia em casa."
      productName="JBL PartyBox Stage 320"
      productSubtitle="Caixa De Som Bluetooth Partybox Stage 320 Jbl - Branca"
      benefits={[
        "Som potente que enche a casa e passa por cima do barulho da esteira",
        "Bateria longa: dura vários treinos sem recarregar",
        "Luzes de festa que deixam o treino mais animado",
        "Conecta no celular por Bluetooth em segundos",
      ]}
      acceptLabel="SIM! Quero minha JBL por {preco}"
      declineLabel="Não, obrigado. Prefiro treinar sem música."
      declineTo="/downsell"
      downsell={{
        offerId: DOWNSELL_BOX_ID,
        eventName: "Downsell2",
        minutes: 3,
        headline: "Promoção imperdível",
        productName: "JBL PartyBox Stage 320",
        acceptLabel: "SIM! Levo a PartyBox por {preco}",
        declineLabel: "Não, obrigado. Dispenso a caixa.",
      }}
    />
  ),
});
