import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Gift, RotateCcw, ShieldCheck, TicketPercent, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logStoreEvent, prepareVerificationHandoff, useVerificationPresence } from "@/lib/analytics";
import { verificationDestination } from "@/lib/verification-destination";
import { PRESELL_COUPON } from "@/lib/presell-coupon";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Você ganhou um super desconto — Lar Achadinhos" },
      { name: "description", content: "Resgate seu desconto de 75% e veja a oferta exclusiva da esteira na Lar Achadinhos." },
      { property: "og:title", content: "Você ganhou um super desconto — Lar Achadinhos" },
      { property: "og:description", content: "Resgate seu desconto de 75% e veja a oferta exclusiva da esteira na Lar Achadinhos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Index,
});

const CTA =
  "presell-cta presell-cta-live h-16 w-full whitespace-normal rounded-2xl bg-primary text-base font-extrabold uppercase tracking-wide text-primary-foreground transition hover:bg-primary/90 active:scale-[0.98]";

function Index() {
  useVerificationPresence();
  const [done, setDone] = useState(false);
  useEffect(() => { void logStoreEvent("VerificationView"); }, []);

  function unlock() {
    if (done) return;
    setDone(true);
    void logStoreEvent("VerificationStarted");
    void logStoreEvent("VerificationCompleted");
    prepareVerificationHandoff();
    // Same tab: TikTok's in-app browser often blocks or freezes new tabs.
    window.location.assign(verificationDestination(window.location.search, window.location.hash));
  }

  return (
    <div className="verification-offer verification-store presell-backdrop flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 pt-6 pb-[max(24px,env(safe-area-inset-bottom))] text-foreground backdrop-blur-[3px]">
      <main
        aria-labelledby="coupon-title"
        className="presell-card w-full max-w-[22rem] animate-in fade-in zoom-in-95 duration-300 overflow-hidden rounded-[28px] bg-background ring-1 ring-foreground/10"
      >
        <div className="px-5 pb-7 pt-8 sm:px-7">
          <section className="text-center">
            <span className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20">
              <span aria-hidden className="absolute -inset-4 rounded-full bg-primary/20 blur-2xl" />
              <Gift className="relative h-8 w-8 animate-bounce text-primary" strokeWidth={2.2} />
            </span>
            <p className="mx-auto mt-3 w-fit rounded-full bg-primary/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">
              Presente liberado
            </p>
            <h1 id="coupon-title" className="mt-3 text-[27px] font-extrabold leading-[1.08] tracking-tight">
              Parabéns! Seu desconto
              <br />
              <span className="text-primary">de 75% foi liberado!</span>
            </h1>
            <p className="mx-auto mt-2 max-w-[19rem] text-[13px] leading-relaxed text-muted-foreground">
              Seu treino em casa pode custar muito menos. Toque abaixo para ver a oferta exclusiva da esteira.
            </p>
          </section>

          <section className="pt-6">
            <div className="presell-ticket" data-presell-ticket>
              <TicketPercent aria-hidden className="h-7 w-7 shrink-0 text-primary" strokeWidth={2} />
              <span aria-hidden className="presell-ticket-divider" />
              <div className="flex flex-1 flex-col text-left">
                <span className="text-xl font-extrabold uppercase tracking-[0.06em] text-foreground">{PRESELL_COUPON}</span>
                <span className="flex items-center gap-1 text-[11px] font-bold text-primary">
                  <Check aria-hidden className="h-3.5 w-3.5" strokeWidth={3} /> Cupom aplicado
                </span>
              </div>
            </div>
            <Button
              type="button"
              size="lg"
              onClick={unlock}
              disabled={done}
              data-presell-cta
              className={`mt-4 ${CTA}`}
            >
              {done ? (
                "Abrindo sua oferta…"
              ) : (
                <span className="flex items-center gap-2">
                  Resgatar desconto <ArrowRight className="h-5 w-5" />
                </span>
              )}
            </Button>
          </section>

          <TrustRow />
        </div>
      </main>
    </div>
  );
}

function TrustRow() {
  return (
    <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-border pt-4 text-[11px] font-medium text-muted-foreground">
      <li className="flex items-center gap-1"><Truck className="h-3.5 w-3.5 text-primary" /> Frete grátis</li>
      <li className="flex items-center gap-1"><RotateCcw className="h-3.5 w-3.5 text-primary" /> Devolução grátis</li>
      <li className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-primary" /> Compra segura</li>
    </ul>
  );
}
