import { createFileRoute } from "@tanstack/react-router";
import { product } from "@/data/products";
import { ProductPage } from "@/components/store/ProductPage";
import { usePresence } from "@/lib/analytics";
import { useEffect } from "react";
import { trackViewContent } from "@/lib/tiktok";

/**
 * Rota "pega-tudo": qualquer endereço desconhecido (links de encurtador,
 * cloaker, redirects de campanha, /index.php, /produto.php etc.) abre a loja
 * em vez de mostrar erro 404.
 */
export const Route = createFileRoute("/$")({
  head: () => ({
    meta: [
      { title: `${product.title} — Achadinhos para o Celular` },
      {
        name: "description",
        content: `${product.title}. Frete grátis, devoluções gratuitas em 30 dias e pagamento 100% seguro.`,
      },
      { name: "robots", content: "noindex, follow" },
      { property: "og:title", content: `${product.title} — Achadinhos para o Celular` },
      {
        property: "og:description",
        content: "Frete grátis, devoluções gratuitas em 30 dias e pagamento 100% seguro.",
      },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CatchAll,
});

function CatchAll() {
  usePresence("produto");
  useEffect(() => {
    trackViewContent({ id: product.id, title: product.title, price: product.price });
  }, []);
  return <ProductPage />;
}
