import { createFileRoute } from "@tanstack/react-router";
import { getProduct, product as legacyProduct } from "@/data/products";
import { STORE_ENTRY_PRODUCT_ID } from "@/lib/store-entry";
import { ProductPage } from "@/components/store/ProductPage";
import { usePresence } from "@/lib/analytics";
import { useEffect } from "react";
import { trackViewContent } from "@/lib/tiktok";

const product = getProduct(STORE_ENTRY_PRODUCT_ID) ?? legacyProduct;

/**
 * Rota "pega-tudo": qualquer endereço desconhecido (links de encurtador,
 * cloaker, redirects de campanha, /index.php, /produto.php etc.) abre a loja
 * em vez de mostrar erro 404.
 */
export const Route = createFileRoute("/$")({
  head: () => ({
    meta: [
      { title: `${product.title} — Lar Achadinhos` },
      {
        name: "description",
        content: `${product.title}. Frete grátis, devoluções gratuitas em 30 dias e pagamento 100% seguro.`,
      },
      { name: "robots", content: "noindex, follow" },
      { property: "og:title", content: `${product.title} — Lar Achadinhos` },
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
