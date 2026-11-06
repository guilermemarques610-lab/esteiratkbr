import { createFileRoute } from "@tanstack/react-router";
import { DOWNSELL_JBL_FINAL_ID, DOWNSELL_JBL_ID } from "@/data/products";
import { OfferPage } from "@/components/store/OfferPage";

export const Route = createFileRoute("/downsell")({
  head: () => ({
    meta: [
      { title: "Mini JBL para o seu treino | Lar Achadinhos" },
      { name: "description", content: "JBL Charge 6 para quem quer som no treino sem ocupar espaço." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Mini JBL para o seu treino" },
      { property: "og:description", content: "Som no treino em uma caixa que cabe na mão." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <OfferPage
      offerId={DOWNSELL_JBL_ID}
      eventName="Downsell"
      minutes={5}
      topBar="🔥 Última chance — esse preço some em"
      badge="Espera, temos uma condição melhor"
      title={<>Tudo bem! Que tal a <span className="text-brand">mini JBL</span> no seu treino? 🎶</>}
      pitch="Entendemos, a PartyBox é grande demais para alguns. A JBL Charge 6 cabe na mão, fica do lado da esteira e garante sua música em todo treino."
      productName="JBL Charge 6"
      productSubtitle="Caixa De Som Bluetooth JBL Charge 6 Azul"
      benefits={[
        "Compacta: cabe no suporte da esteira ou na mochila",
        "Resistente a água e suor",
        "Bateria para vários treinos sem recarregar",
        "Conecta no celular por Bluetooth em segundos",
      ]}
      acceptLabel="SIM! Quero a JBL por {preco}"
      declineLabel="Não, obrigado. Dispenso essa oferta."
      declineTo="/obrigado"
      downsell={{
        offerId: DOWNSELL_JBL_FINAL_ID,
        eventName: "Downsell3",
        minutes: 3,
        headline: "Promoção imperdível",
        productName: "JBL Charge 6",
        acceptLabel: "SIM! Levo a mini JBL por {preco}",
        declineLabel: "Não, obrigado. Vou ficar só com a esteira.",
      }}
    />
  ),
});
