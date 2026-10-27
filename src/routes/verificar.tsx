import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { Circle, ShieldCheck, ShoppingBag } from "lucide-react";
import { logStoreEvent } from "@/lib/analytics";
import { StoreLogo } from "@/components/store/StoreLogo";
import { Button } from "@/components/ui/button";
import { verificationDestination } from "@/lib/verification-destination";
import treadmillImage from "@/assets/reference/01795f57556dcb55.webp.asset.json";

export const Route = createFileRoute("/verificar")({
  head: () => ({
    meta: [
      { title: "Confirmação de acesso à esteira — Lar Achadinhos" },
      { name: "description", content: "Confirme para continuar à oferta da Esteira Elétrica Ergométrica na Lar Achadinhos." },
      { property: "og:title", content: "Confirmação de acesso à esteira — Lar Achadinhos" },
      { property: "og:description", content: "Confirme para continuar à oferta da Esteira Elétrica Ergométrica na Lar Achadinhos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Verificar,
});

function Verificar() {
  const destination = useRouterState({ select: (state) => verificationDestination(state.location.searchStr, state.location.hash) });
  const lastClick = useRef(0);
  useEffect(() => { void logStoreEvent("VerificationView"); }, []);

  return <div className="verification-offer verification-store flex min-h-svh items-center justify-center bg-background px-4 py-6 text-foreground">
    <main className="verification-store-panel w-full max-w-[374px] overflow-hidden rounded-lg border border-border bg-card text-center">
      <header className="store-header-background flex items-center justify-between gap-3 px-5 py-3 text-store-header-foreground">
        <span className="text-sm font-semibold">Lar Achadinhos</span>
        <span className="flex items-center gap-1.5 text-xs font-semibold"><ShoppingBag className="size-4" aria-hidden="true" /> Oficial</span>
      </header>
      <div className="px-5 pb-6 pt-5">
        <StoreLogo className="mx-auto size-16" />
        <h1 className="mt-4 text-2xl font-bold leading-tight">Confirme antes de<br />continuar</h1>
        <p className="mt-3 text-base leading-relaxed text-foreground">Toque no botão abaixo para confirmar e ver sua esteira na Lar Achadinhos.</p>
        <img src={treadmillImage.url} alt="Esteira Elétrica Ergométrica Dobrável" width={260} height={160} fetchPriority="high" decoding="async" className="mx-auto mt-3 h-28 w-full object-contain" />
        <p className="mt-1 text-sm font-medium">Esteira Elétrica Ergométrica Dobrável</p>
        <Button asChild variant="outline" className="mt-5 h-auto min-h-24 w-full touch-manipulation justify-between gap-3 whitespace-normal rounded-xl border-2 border-border bg-secondary px-4 py-4 text-left hover:bg-brand-soft active:scale-[0.99] focus-visible:ring-4 [&_svg]:shrink-0">
          <a href={destination} target="_blank" rel="noopener noreferrer" aria-label="Confirmar e ver a esteira"
            onClick={(event) => {
              if (Date.now() - lastClick.current < 700) { event.preventDefault(); return; }
              lastClick.current = Date.now();
              event.currentTarget.href = verificationDestination(window.location.search, window.location.hash);
              void logStoreEvent("VerificationContinue");
            }}>
            <Circle className="size-8 text-brand" aria-hidden="true" />
            <span className="flex-1"><span className="block text-lg font-bold leading-tight">Confirmar e continuar</span><span className="mt-1 block text-sm font-normal text-muted-foreground">Ver a esteira em uma nova aba</span></span>
            <span className="flex flex-col items-center gap-1 text-brand"><ShieldCheck className="size-7" aria-hidden="true" /><span className="text-center text-[10px] font-semibold leading-tight">PRÓXIMO<br />PASSO</span></span>
          </a>
        </Button>
        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">Toque em qualquer parte do botão para ir direto à página do produto.</p>
      </div>
      <footer className="border-t border-border bg-secondary px-4 py-3 text-xs text-muted-foreground">Confirmação de acesso · Lar Achadinhos</footer>
    </main>
  </div>;
}