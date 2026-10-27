import { createFileRoute } from "@tanstack/react-router";
import { Storefront } from "@/components/store/Storefront";
import { usePresence } from "@/lib/analytics";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lar Achadinhos — Loja oficial" },
      { name: "description", content: "Achados para sua casa com frete grátis, cupons e devolução gratuita em 30 dias." },
      { property: "og:title", content: "Lar Achadinhos — Loja oficial" },
      { property: "og:description", content: "Achados para sua casa com frete grátis, cupons e devolução gratuita." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  usePresence("produto");
  return <Storefront />;
}
