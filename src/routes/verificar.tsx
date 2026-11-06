import { createFileRoute, redirect } from "@tanstack/react-router";

/** The gate now lives at the site root; campaign links to /verificar keep working. */
export const Route = createFileRoute("/verificar")({
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  beforeLoad: ({ location }) => {
    throw redirect({
      to: "/",
      search: Object.fromEntries(new URLSearchParams(location.searchStr)),
      hash: location.hash.replace(/^#/, ""),
    });
  },
  component: VerificarRedirect,
});

function VerificarRedirect() {
  return null;
}
