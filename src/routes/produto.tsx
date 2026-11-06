import { createFileRoute } from "@tanstack/react-router";
import { getProduct, product } from "@/data/products";
import { ProductPage } from "@/components/store/ProductPage";
import { usePresence, logStoreEvent } from "@/lib/analytics";
import { useEffect } from "react";
import { trackViewContent } from "@/lib/tiktok";

export const Route = createFileRoute("/produto")({
  validateSearch: (search: Record<string, unknown>): Record<string, unknown> & { id?: string; add?: string; trail?: string } => ({
    ...search,
    ...(typeof search['id'] === "string" ? { id: search['id'] } : {}),
    ...(search['add'] === "1" ? { add: "1" } : {}),
    ...(typeof search['trail'] === "string" ? { trail: search['trail'] } : {}),
  }),
  loaderDeps: ({ search }) => ({ id: search.id }),
  loader: ({ deps }) => getProduct(deps.id) ?? product,
  head: ({ loaderData }) => {
    const product = loaderData ?? getProduct();
    if (!product) return {};
    return ({
    links: product.images[0] ? [{ rel: "preload", as: "image", href: product.images[0], fetchPriority: "high" }] : [],
    meta: [
      { title: `${product.title} — Lar Achadinhos` },
      { name: "description", content: `${product.title}. Frete grátis, devoluções gratuitas em 30 dias e pagamento 100% seguro.` },
      { property: "og:title", content: `${product.title} — Lar Achadinhos` },
      { property: "og:description", content: "Frete grátis, devoluções gratuitas em 30 dias e pagamento 100% seguro." },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }); },
  component: Produto,
});

function Produto() {
  const product = Route.useLoaderData();
  const { add } = Route.useSearch();
  usePresence("produto");
  useEffect(() => {
    void logStoreEvent("OfferView");
    trackViewContent({ id: product.id, title: product.title, price: product.price });
  }, [product]);
  return <ProductPage key={`${product.id}-${add ?? ""}`} product={product} chooseOptions={add === "1"} />;
}
