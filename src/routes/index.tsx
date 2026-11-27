import { createFileRoute, redirect } from "@tanstack/react-router";

/** The site root opens the public storefront, preserving campaign parameters. */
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
  beforeLoad: ({ location }) => {
    throw redirect({
      to: "/loja",
      search: Object.fromEntries(new URLSearchParams(location.searchStr)) as never,
      hash: location.hash.replace(/^#/, ""),
    });
  },
  component: () => null,
});
