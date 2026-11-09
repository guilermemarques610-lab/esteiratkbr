import { createFileRoute } from "@tanstack/react-router";
import { StockCheckPresell } from "@/components/presell/StockCheckPresell";

export const Route = createFileRoute("/verificacao03")({
  head: () => ({
    meta: [
      { title: "Casa & Conforto — Consulta de disponibilidade" },
      { name: "description", content: "Consulte a disponibilidade de envio para sua região." },
      { property: "og:title", content: "Casa & Conforto — Consulta de disponibilidade" },
      { property: "og:description", content: "Consulte a disponibilidade de envio para sua região." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StockCheckPresell,
});
