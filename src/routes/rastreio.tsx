import { createFileRoute } from "@tanstack/react-router";
import { OrderTrackingPage } from "@/components/store/OrderTrackingPage";
export const Route = createFileRoute("/rastreio")({
  head: () => ({ meta: [
    { title: "Rastrear pedido — Lar Achadinhos" }, { name: "description", content: "Acompanhe as informações reais de envio do seu pedido na Lar Achadinhos." },
    { property: "og:title", content: "Rastrear pedido — Lar Achadinhos" }, { property: "og:description", content: "Acompanhamento privado da entrega do seu pedido." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" },
  ] }), component: () => <OrderTrackingPage />,
});