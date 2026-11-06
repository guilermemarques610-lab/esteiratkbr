import { createFileRoute } from "@tanstack/react-router";
import { OrderTrackingPage } from "@/components/store/OrderTrackingPage";
export const Route = createFileRoute("/confirmacao")({
  head: () => ({ meta: [
    { title: "Confirmação do pedido — Lar Achadinhos" }, { name: "description", content: "Confirmação privada do pagamento e acompanhamento do seu pedido na Lar Achadinhos." },
    { property: "og:title", content: "Confirmação do pedido — Lar Achadinhos" }, { property: "og:description", content: "Consulte a confirmação do seu pedido." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" },
  ] }), component: () => <OrderTrackingPage confirmation />,
});