import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ArrowRight, ShieldCheck, ShoppingBag } from "lucide-react";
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
    <main className="verification-store-panel w-full max-w-[400px] overflow-hidden rounded-lg border border-border bg-card text-center">
      <header className="store-header-background flex items-center justify-between gap-3 px-5 py-3 text-store-header-foreground">
        <span className="text-sm font-semibold">Lar Achadinhos</span>
        <span className="flex items-center gap-1.5 text-xs font-semibold"><ShoppingBag className="size-4" aria-hidden="true" /> Oficial</span>
      </header>
      <div className="px-6 pb-6 pt-5">
        <StoreLogo className="mx-auto size-16" />
        <p className="mx-auto mt-4 flex w-fit items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-[11px] font-semibold text-muted-foreground">
          <ShieldCheck className="size-3.5 text-brand" aria-hidden="true" /> Verificação rápida
        </p>
        <h1 className="mt-3 text-[26px] font-bold leading-tight">Confirme antes de<br />continuar</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">Um toque e sua esteira abre<br />na loja Lar Achadinhos.</p>

        <Button asChild variant="default" className="verification-cta mt-6 w-full rounded-xl px-5 text-lg font-bold">
          <a href={destination} target="_blank" rel="noopener noreferrer" aria-describedby="verification-cta-note"
            aria-label="Confirmar e continuar: abrir a esteira em uma nova aba"
            onClick={(event) => {
              if (Date.now() - lastClick.current < 700) { event.preventDefault(); return; }
              lastClick.current = Date.now();
              event.currentTarget.href = verificationDestination(window.location.search, window.location.hash);
              void logStoreEvent("VerificationContinue");
            }}>
            <span>Confirmar e continuar</span>
            <ArrowRight className="size-6" aria-hidden="true" />
          </a>
        </Button>

        <p id="verification-cta-note" className="mt-3 text-[13px] font-medium text-muted-foreground">A loja abre em uma nova aba.</p>

        <div className="mt-6 flex items-center gap-3 rounded-lg border border-border bg-secondary px-3 py-2 text-left">
          <img src={treadmillImage.url} alt="" width={56} height={56} decoding="async" className="size-14 shrink-0 object-contain" />
          <span className="text-xs leading-snug text-muted-foreground">
            <span className="block font-semibold text-foreground">Esteira Elétrica Ergométrica Dobrável</span>
            Sua oferta continua a mesma depois da confirmação.
          </span>
        </div>
      </div>
      <footer className="border-t border-border bg-secondary px-4 py-3 text-[10px] text-muted-foreground">Confirmação de acesso · Lar Achadinhos</footer>
    </main>
  </div>;
}
