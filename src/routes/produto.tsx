import { createFileRoute } from "@tanstack/react-router";
import { getProduct, product } from "@/data/products";
import { ProductPage } from "@/components/store/ProductPage";
import { usePresence, logStoreEvent } from "@/lib/analytics";
import { useEffect } from "react";
import { trackViewContent } from "@/lib/tiktok";
import { fetchImportedProduct } from "@/lib/imported-catalog";
import { isEditorPreview } from "@/lib/editor-preview";

export const Route = createFileRoute("/produto")({
  validateSearch: (search: Record<string, unknown>): Record<string, unknown> & { id?: string; add?: string; trail?: string } => ({
    ...search,
    ...(typeof search['id'] === "string" ? { id: search['id'] } : {}),
    ...(search['add'] === "1" ? { add: "1" } : {}),
    ...(typeof search['trail'] === "string" ? { trail: search['trail'] } : {}),
  }),
  loaderDeps: ({ search }) => ({ id: search.id }),
  loader: async ({ deps }) => {
    const fixed = getProduct(deps.id);
    if (fixed || !deps.id || isEditorPreview()) return fixed ?? product;
    return await fetchImportedProduct(deps.id, product) ?? product;
  },
  head: ({ loaderData }) => {
    const product = loaderData ?? getProduct();
    if (!product) return {};
    const image = product.images[0];
    const absoluteImage = image?.startsWith("https://") ? image : undefined;
    return ({
    links: image ? [{ rel: "preload", as: "image", href: image, fetchPriority: "high" }] : [],
    meta: [
      { title: `${product.title} — Lar Achadinhos` },
      { name: "description", content: `${product.title}. Frete grátis, devoluções gratuitas em 30 dias e pagamento 100% seguro.` },
      { property: "og:title", content: `${product.title} — Lar Achadinhos` },
      { property: "og:description", content: "Frete grátis, devoluções gratuitas em 30 dias e pagamento 100% seguro." },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(absoluteImage ? [
        { property: "og:image", content: absoluteImage },
        { name: "twitter:image", content: absoluteImage },
      ] : []),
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
