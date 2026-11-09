import { createFileRoute } from "@tanstack/react-router";
import { StockCheckPresell } from "@/components/presell/StockCheckPresell";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Casa & Conforto" },
      { name: "description", content: "Artigos e utilidades para o seu lar." },
      { property: "og:title", content: "Casa & Conforto" },
      { property: "og:description", content: "Artigos e utilidades para o seu lar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StockCheckPresell,
});
