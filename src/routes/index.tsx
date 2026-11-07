import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Check, Copy, Gift, RotateCcw, ShieldCheck, TicketPercent, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { copyTextToClipboard } from "@/lib/clipboard";
import { logStoreEvent, prepareVerificationHandoff, useVerificationPresence } from "@/lib/analytics";
import { verificationDestination } from "@/lib/verification-destination";
import { isValidPresellCoupon, PRESELL_COUPON } from "@/lib/presell-coupon";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Você ganhou um super desconto — Lar Achadinhos" },
      { name: "description", content: "Digite seu cupom e libere a oferta exclusiva da esteira na Lar Achadinhos." },
      { property: "og:title", content: "Você ganhou um super desconto — Lar Achadinhos" },
      { property: "og:description", content: "Digite seu cupom e libere a oferta exclusiva da esteira na Lar Achadinhos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Index,
});

const TICKET_FIELD =
  "h-full flex-1 border-0 bg-transparent p-0 text-left text-xl font-extrabold uppercase tracking-[0.06em] text-foreground placeholder:text-muted-foreground/70 placeholder:font-extrabold placeholder:tracking-[0.06em] focus-visible:outline-none focus-visible:ring-0";
const CTA =
  "presell-cta h-14 w-full whitespace-normal rounded-2xl bg-primary text-base font-extrabold text-primary-foreground transition hover:bg-primary/90 active:scale-[0.98]";

function Index() {
  useVerificationPresence();
  const destination = useRouterState({ select: (state) => verificationDestination(state.location.searchStr, state.location.hash) });
  const [coupon, setCoupon] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const ready = isValidPresellCoupon(coupon);
  const started = useRef(false);
  const copiedTimer = useRef<number | null>(null);
  useEffect(() => { void logStoreEvent("VerificationView"); }, []);
  useEffect(() => () => { if (copiedTimer.current) window.clearTimeout(copiedTimer.current); }, []);

  async function copyCoupon() {
    if (!(await copyTextToClipboard(PRESELL_COUPON))) return;
    setCopied(true);
    if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopied(false), 2000);
  }

  const markStarted = () => {
    if (started.current) return;
    started.current = true;
    void logStoreEvent("VerificationStarted");
  };

  function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (done) return;
    markStarted();
    if (!isValidPresellCoupon(coupon)) {
      void logStoreEvent("VerificationCouponError");
      setError(`Cupom inválido. Digite ${PRESELL_COUPON} para liberar sua oferta.`);
      return;
    }
    setDone(true);
    void logStoreEvent("VerificationCompleted");
    prepareVerificationHandoff();
    const url = verificationDestination(window.location.search, window.location.hash) || destination;
    const tab = window.open(url, "_blank", "noopener,noreferrer");
    if (!tab) window.setTimeout(() => window.location.assign(url), 500);
  }

  return (
    <div className="verification-offer verification-store presell-backdrop flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 pt-6 pb-[max(24px,env(safe-area-inset-bottom))] text-foreground backdrop-blur-[3px]">
      <main
        aria-labelledby="coupon-title"
        className="presell-card w-full max-w-[22rem] animate-in fade-in zoom-in-95 duration-300 overflow-hidden rounded-[28px] bg-background ring-1 ring-foreground/10"
      >
        <div className="px-5 pb-7 pt-8 sm:px-7">
          <section className="text-center">
            <span className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20">
              <span aria-hidden className="absolute -inset-4 rounded-full bg-primary/20 blur-2xl" />
              <Gift className="relative h-7 w-7 text-primary" strokeWidth={2.2} />
            </span>
            <p className="mx-auto mt-3 w-fit rounded-full bg-primary/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">
              Presente liberado
            </p>
            <h1 id="coupon-title" className="mt-3 text-[27px] font-extrabold leading-[1.08] tracking-tight">
              Você ganhou um
              <br />
              <span className="text-primary">super desconto!</span>
            </h1>
            <p className="mx-auto mt-2 max-w-[19rem] text-[13px] leading-relaxed text-muted-foreground">
              Seu treino em casa pode custar muito menos. Libere a oferta exclusiva da esteira.
            </p>
          </section>

          <section className="pt-6" aria-live="polite">
            <form onSubmit={unlock} noValidate>
              <div className="flex items-center justify-center gap-2">
                <label htmlFor="exclusive-coupon" className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-foreground">
                  Digite seu cupom
                </label>
                <button
                  type="button"
                  onClick={copyCoupon}
                  data-presell-copy
                  aria-label={`Copiar cupom ${PRESELL_COUPON}`}
                  className="presell-coupon-copy rounded-lg border border-dashed border-primary/45 bg-primary/10 px-2 py-0.5 text-[11px] font-black uppercase tracking-[0.18em] text-primary"
                >
                  {PRESELL_COUPON}
                  {copied ? (
                    <Check aria-hidden className="h-3 w-3" strokeWidth={3} />
                  ) : (
                    <Copy aria-hidden className="h-3 w-3" strokeWidth={2.4} />
                  )}
                </button>
              </div>
              <div className="presell-ticket mt-2">
                <TicketPercent aria-hidden className="h-7 w-7 shrink-0 text-primary" strokeWidth={2} />
                <span aria-hidden className="presell-ticket-divider" />
                <Input
                  id="exclusive-coupon"
                  value={coupon}
                  onChange={event => { markStarted(); setCoupon(event.target.value); setError(""); }}
                  placeholder={PRESELL_COUPON}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  inputMode="text"
                  disabled={done}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "coupon-error" : undefined}
                  className={TICKET_FIELD}
                />
              </div>
              {error ? (
                <p id="coupon-error" role="alert" className="mt-3 flex items-center justify-center gap-1.5 text-[13px] font-medium text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {error}
                </p>
              ) : null}
              <Button
                type="submit"
                size="lg"
                disabled={done}
                data-presell-cta
                data-ready={ready ? "true" : "false"}
                className={`mt-4 ${CTA} ${ready && !done ? "presell-cta-live" : ""}`}
              >
                {done ? (
                  "Abrindo sua oferta…"
                ) : (
                  <span className="flex items-center gap-2">
                    Liberar <ArrowRight className="h-5 w-5" />
                  </span>
                )}
              </Button>
            </form>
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
