import { createFileRoute, redirect } from "@tanstack/react-router";
import { getProduct } from "@/data/products";

/** Oferta direta da bicicleta spinning ergométrica (catálogo ref-20450). */
const BICYCLE_PRODUCT_ID = "ref-20450";

/**
 * Atalho de campanha: /bicicleta abre a oferta da bicicleta sem passar pela
 * tela de verificação. Parâmetros de campanha e o fragmento continuam valendo,
 * mas nenhum endereço consegue trocar o produto anunciado.
 */
export const Route = createFileRoute("/bicicleta")({
  head: () => {
    const bicycle = getProduct(BICYCLE_PRODUCT_ID);
    const title = bicycle?.title ?? "Bicicleta Spinning Ergométrica";
    return {
      meta: [
        { title: `${title} — Lar Achadinhos` },
        {
          name: "description",
          content: `${title}. Frete grátis, devolução gratuita em 30 dias e pagamento 100% seguro.`,
        },
        { property: "og:title", content: `${title} — Lar Achadinhos` },
        {
          property: "og:description",
          content: "Frete grátis, devolução gratuita em 30 dias e pagamento 100% seguro.",
        },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  beforeLoad: ({ location }) => {
    const params = new URLSearchParams(location.searchStr);
    params.set("id", BICYCLE_PRODUCT_ID);
    params.delete("add");
    throw redirect({
      to: "/produto",
      search: Object.fromEntries(params),
      hash: location.hash.replace(/^#/, ""),
    });
  },
  component: BicicletaRedirect,
});

function BicicletaRedirect() {
  return null;
}
