import { createFileRoute } from "@tanstack/react-router";
import { Storefront } from "@/components/store/Storefront";
import { usePresence } from "@/lib/analytics";

export const Route = createFileRoute("/verificar")({
  head: () => ({
    meta: [
      { title: "Acesso à loja — Lar Achadinhos" },
      { name: "description", content: "Acesse a loja Lar Achadinhos para conferir os produtos e ofertas." },
      { property: "og:title", content: "Acesso à loja — Lar Achadinhos" },
      { property: "og:description", content: "Acesse a loja Lar Achadinhos para conferir os produtos e ofertas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Verificar,
});

function Verificar() {
  usePresence("produto");
  return <Storefront />;
}