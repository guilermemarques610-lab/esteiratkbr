import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { logStoreEvent } from "@/lib/analytics";
import { StoreLogo } from "@/components/store/StoreLogo";
import { Button } from "@/components/ui/button";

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
  const destination = useRouterState({ select: (state) => `/${state.location.searchStr}${state.location.hash ? `#${state.location.hash}` : ""}` });
  const lastClick = useRef(0);
  useEffect(() => { void logStoreEvent("VerificationView"); }, []);

  return (
    <div className="verification-offer flex min-h-screen flex-col bg-background text-foreground">
      <header className="store-header-background px-5 py-4 text-store-header-foreground">
        <div className="mx-auto flex w-full max-w-sm items-center justify-between">
          <span className="text-sm font-semibold">Lar Achadinhos</span>
          <ShoppingBag className="size-5" aria-hidden="true" />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-6 py-12 text-center">
        <StoreLogo className="size-20" />
        <h1 className="mt-5 text-2xl font-bold">Lar Achadinhos</h1>
        <p className="mt-2 text-sm text-muted-foreground">Continue para acessar nossa loja.</p>
        <Button asChild size="lg" className="mt-7 h-12 w-full bg-brand text-brand-foreground hover:bg-brand/90">
          <a href={destination} target="_blank" rel="noopener noreferrer"
            onClick={(event) => {
              if (Date.now() - lastClick.current < 700) { event.preventDefault(); return; }
              lastClick.current = Date.now();
              event.currentTarget.href = `/${window.location.search}${window.location.hash}`;
              void logStoreEvent("VerificationContinue");
            }}>
            Entrar na loja <ArrowRight aria-hidden="true" />
          </a>
        </Button>
        <p className="mt-3 text-xs text-muted-foreground">Abre em uma nova aba.</p>
      </main>
      <footer className="border-t border-border px-5 py-4 text-center text-xs text-muted-foreground">Lar Achadinhos</footer>
    </div>
  );
}