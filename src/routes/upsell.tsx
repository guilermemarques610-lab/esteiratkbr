import { createFileRoute } from "@tanstack/react-router";
import { DOWNSELL_BIKE_ID, UPSELL_BIKE_ID } from "@/data/products";
import { OfferPage } from "@/components/store/OfferPage";

export const Route = createFileRoute("/upsell")({
  head: () => ({
    meta: [
      { title: "Oferta exclusiva: complete sua academia em casa | Lar Achadinhos" },
      { name: "description", content: "Bicicleta Spinning com oferta única para quem acabou de comprar a esteira." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Oferta exclusiva: bicicleta spinning" },
      { property: "og:description", content: "Cardio em dobro sem sair de casa, em uma oferta que só aparece agora." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <OfferPage
      offerId={UPSELL_BIKE_ID}
      eventName="Upsell1"
      minutes={10}
      topBar="⚠️ Não feche esta página — oferta única expira em"
      badge="Pagamento da esteira confirmado ✓"
      title={<>Transforme sua sala em uma <span className="text-brand">academia completa</span> 🚴</>}
      pitch="A esteira cuida da corrida. A bicicleta spinning queima gordura pesado sem forçar o joelho. Juntas, você alterna os treinos, não enjoa da rotina e vê resultado mais rápido."
      productName="Bicicleta Spinning Profissional"
      productSubtitle="Com monitor · suporta até 120 kg"
      benefits={[
        "Até 600 calorias em 40 minutos de pedal",
        "Baixo impacto: poupa joelhos e coluna nos dias de descanso da corrida",
        "Monitor mostra tempo, velocidade, distância e calorias",
        "Treine vendo série ou novela, no seu horário, sem pagar academia",
      ]}
      tip="💡 Uma mensalidade de academia custa mais que essa bicicleta. Aqui você paga uma vez e treina para sempre."
      acceptLabel="SIM! Quero completar minha academia"
      declineLabel="Não, obrigado. Vou ficar só com a esteira."
      declineTo="/upsell2"
      downsell={{
        offerId: DOWNSELL_BIKE_ID,
        eventName: "Downsell1",
        minutes: 3,
        headline: "Promoção imperdível",
        productName: "Bicicleta Spinning com monitor",
        acceptLabel: "SIM! Levo a bicicleta por {preco}",
        declineLabel: "Não, obrigado. Quero só a esteira.",
      }}
    />
  ),
});
