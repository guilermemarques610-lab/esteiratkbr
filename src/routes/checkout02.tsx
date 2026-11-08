import { createFileRoute } from "@tanstack/react-router";
import { CheckoutPage } from "./checkout";

export const Route = createFileRoute("/checkout02")({
  validateSearch: (search: Record<string, unknown>): Record<string, unknown> & { origem?: "oferta" } => ({
    ...search,
    ...(search["origem"] === "oferta" ? { origem: "oferta" as const } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Finalizar pedido" },
      { name: "description", content: "Revise seu pedido, informe o endereço e pague via Pix." },
      { property: "og:title", content: "Finalizar pedido" },
      { property: "og:description", content: "Endereço, entrega e pagamento via Pix." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => <CheckoutPage variant="02" />,
});
