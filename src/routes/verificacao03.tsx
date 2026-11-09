import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BadgeCheck, Factory, MapPin, PackageCheck, ShieldCheck } from "lucide-react";
import { Confetti, SlideToUnlock } from "@/components/presell/SlideToUnlock";
import { logStoreEvent, prepareVerificationHandoff, useVerificationPresence } from "@/lib/analytics";
import { verificationDestination } from "@/lib/verification-destination";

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
  component: Verificacao03,
});

function Verificacao03() {
  useVerificationPresence();
  const [done, setDone] = useState(false);
  useEffect(() => { void logStoreEvent("VerificationView"); }, []);

  function unlock() {
    if (done) return;
    setDone(true);
    void logStoreEvent("VerificationStarted");
    void logStoreEvent("VerificationCompleted");
    prepareVerificationHandoff();
    const dest = verificationDestination(window.location.search, window.location.hash);
    // Same tab (in-app browsers block new tabs).
    window.setTimeout(() => window.location.assign(dest), 850);
  }

  return (
    <div className="verification-offer verification-store presell-backdrop flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 pt-6 pb-[max(24px,env(safe-area-inset-bottom))] text-foreground backdrop-blur-[3px]">
      <main aria-labelledby="stock-title" className="presell-card w-full max-w-[22rem] animate-in fade-in zoom-in-95 duration-300 overflow-hidden rounded-[28px] bg-background ring-1 ring-foreground/10">
        <div className="px-5 pb-7 pt-8 sm:px-7">
          <section className="text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20">
              <Factory className="h-8 w-8 text-primary" strokeWidth={2.2} />
            </span>
            <p className="mx-auto mt-3 flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">
              <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" /> Condição de fábrica
            </p>
            <h1 id="stock-title" className="mt-3 text-[25px] font-extrabold leading-[1.1] tracking-tight">
              Verificar disponibilidade para envio
            </h1>
            <p className="mx-auto mt-2 max-w-[19rem] text-[13px] leading-relaxed text-muted-foreground">
              Consulte se há unidades disponíveis para a sua região.
            </p>
          </section>

          <section className="pt-6">
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-muted/40 p-3 text-left">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                <PackageCheck className="h-6 w-6 text-primary" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold leading-tight">Esteira Ergométrica Dobrável</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-primary">
                  <MapPin className="h-3 w-3" /> Lote com unidades liberadas para envio
                </p>
              </div>
            </div>
            <div className="mt-4">
              <SlideToUnlock onUnlock={unlock} disabled={done} label="Consultar estoque" doneLabel="Disponível para envio!" ariaLabel="Arraste para consultar o estoque" />
            </div>
            <p className="mt-2 text-center text-[11px] font-medium text-muted-foreground">
              {done ? "Consultando disponibilidade…" : "Deslize até o fim para consultar o estoque"}
            </p>
            {done && <Confetti />}
          </section>

          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-border pt-4 text-[11px] font-medium text-muted-foreground">
            <li className="flex items-center gap-1"><Factory className="h-3.5 w-3.5 text-primary" /> Envio direto da fábrica</li>
            <li className="flex items-center gap-1"><BadgeCheck className="h-3.5 w-3.5 text-primary" /> Garantia oficial</li>
            <li className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-primary" /> Rastreio do pedido</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
