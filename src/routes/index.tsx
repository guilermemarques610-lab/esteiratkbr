import { createFileRoute } from "@tanstack/react-router";
import { product } from "@/data/products";
import { ProductPage } from "@/components/store/ProductPage";
import { usePresence } from "@/lib/analytics";
import { useEffect } from "react";
import { trackViewContent } from "@/lib/tiktok";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `${product.title} — Achadinhos para o Celular` },
      { name: "description", content: `${product.title}. Frete grátis, devoluções gratuitas em 30 dias e pagamento 100% seguro.` },
      { property: "og:title", content: `${product.title} — Achadinhos para o Celular` },
      { property: "og:description", content: "Frete grátis, devoluções gratuitas em 30 dias e pagamento 100% seguro." },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  usePresence("produto");
  useEffect(() => {
    trackViewContent({ id: product.id, title: product.title, price: product.price });
  }, []);
  return <ProductPage />;
}
