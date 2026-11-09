import { createFileRoute } from "@tanstack/react-router";
import { CouponPresell } from "@/components/presell/CouponPresell";

/** Pré-sell antiga (cupom + deslize) continua disponível para trocar quando quiser. */
export const Route = createFileRoute("/verificacao01")({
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
  component: CouponPresell,
});
