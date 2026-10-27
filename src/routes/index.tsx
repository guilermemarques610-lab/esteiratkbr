import { createFileRoute, redirect } from "@tanstack/react-router";
import { storeEntrySearch } from "@/lib/store-entry";

export const Route = createFileRoute("/")({
  beforeLoad: ({ location }) => {
    throw redirect({ to: "/produto", search: storeEntrySearch(location.search), hash: location.hash, replace: true });
  },
  head: () => ({
    meta: [
      { title: "Esteira Elétrica Ergonômica — Lar Achadinhos" },
      { name: "description", content: "Achados para sua casa com frete grátis, cupons e devolução gratuita em 30 dias." },
      { property: "og:title", content: "Esteira Elétrica Ergonômica — Lar Achadinhos" },
      { property: "og:description", content: "Achados para sua casa com frete grátis, cupons e devolução gratuita." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
