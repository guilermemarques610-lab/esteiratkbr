import { createFileRoute } from "@tanstack/react-router";
import { authorizeCatalog } from "@/lib/catalog.functions";
import { CartProvider } from "@/lib/cart";
import { Storefront } from "@/components/store/Storefront";

export const Route = createFileRoute("/_authenticated/admin/catalogo")({
  loader: () => authorizeCatalog(),
  head: () => ({ meta: [
    { title: "Catálogo privado — Lar Achadinhos" },
    { name: "description", content: "Consulta privada das ofertas da Lar Achadinhos." },
    { property: "og:title", content: "Catálogo privado — Lar Achadinhos" },
    { property: "og:description", content: "Consulta privada das ofertas da loja." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: Catalog,
});

function Catalog() {
  return <div className="catalog-preview"><CartProvider><Storefront /></CartProvider></div>;
}