import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { logStoreEvent, prepareVerificationHandoff, useVerificationPresence } from "@/lib/analytics";
import { verificationDestination } from "@/lib/verification-destination";

export const Route = createFileRoute("/")({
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
  component: Index,
});

function Index() {
  useVerificationPresence();
  const destination = useRouterState({ select: (state) => verificationDestination(state.location.searchStr, state.location.hash) });
  useEffect(() => { void logStoreEvent("VerificationView"); }, []);

  return <div className="verification-offer verification-store flex min-h-svh items-center justify-center bg-background px-4 py-6 text-foreground">
    <main className="verification-store-panel w-full max-w-[374px] overflow-hidden rounded-lg border border-border bg-card text-center">
      <header className="store-header-background flex items-center justify-between gap-3 px-5 py-3 text-store-header-foreground">
        <span className="text-sm font-semibold">Lar Achadinhos</span>
      </header>
      <div className="px-5 pb-6 pt-5">
        <h1 className="text-2xl font-bold leading-tight">Confirme antes de<br />continuar</h1>
        <EmojiCheck destination={destination} />
      </div>
      <footer className="border-t border-border bg-secondary px-4 py-3 text-xs text-muted-foreground">Confirmação de acesso · Lar Achadinhos</footer>
    </main>
  </div>;
}
const EMOJIS = ["⭐", "🎉", "😂", "💖", "🎵", "🔥"];

function pickSequence() {
  return [...EMOJIS].sort(() => Math.random() - 0.5).slice(0, 3);
}

function EmojiCheck({ destination }: { destination: string }) {
  const [target, setTarget] = useState(["🎉", "🔥", "⭐"]);
  const [step, setStep] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const lastTap = useRef(0);
  const started = useRef(false);
  useEffect(() => { setTarget(pickSequence()); }, []);

  const tap = (emoji: string) => {
    if (done || Date.now() - lastTap.current < 250) return;
    lastTap.current = Date.now();
    if (!started.current) { started.current = true; void logStoreEvent("VerificationStarted"); }
    if (emoji !== target[step]) {
      setWrong(emoji); setStep(0);
      window.setTimeout(() => setWrong(null), 450);
      return;
    }
    if (step < 2) { setStep(step + 1); return; }
    setDone(true);
    void logStoreEvent("VerificationCompleted");
    prepareVerificationHandoff();
    const url = verificationDestination(window.location.search, window.location.hash) || destination;
    const tab = window.open(url, "_blank", "noopener,noreferrer");
    if (!tab) window.setTimeout(() => window.location.assign(url), 500);
  };

  return <section className="mt-5" aria-labelledby="emoji-check-title">
    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand"><ShieldCheck className="size-4" aria-hidden="true" /> Verificação</span>
    <h2 id="emoji-check-title" className="mt-3 text-xl font-extrabold leading-tight">Confirme que<br /><span className="text-brand">você é uma pessoa</span></h2>
    <p className="mt-2 text-sm text-muted-foreground">Toque nos emojis na ordem mostrada acima.</p>
    <div className="mt-3 flex justify-center gap-4 text-2xl" aria-label={`Ordem: ${target.join(", ")}`}>
      {target.map((e, i) => <span key={i} className={`transition-opacity ${i < step || done ? "opacity-100" : "opacity-50"}`}>{e}</span>)}
    </div>
    <div className="relative mt-3 rounded-2xl border border-border bg-muted p-3">
      <div className="grid grid-cols-3 gap-3">
        {EMOJIS.map((e) => {
          const picked = (done ? target : target.slice(0, step)).includes(e);
          return <button key={e} type="button" onClick={() => tap(e)} disabled={done} aria-label={`Emoji ${e}`} aria-pressed={picked}
            className={`relative mx-auto flex aspect-square w-full max-w-20 touch-manipulation items-center justify-center rounded-full text-3xl shadow-md transition-all duration-150 active:scale-90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring ${picked ? "border-2 border-success bg-success/10" : "border-2 border-transparent bg-card"} ${wrong === e ? "animate-pulse ring-2 ring-destructive" : ""}`}>
            {e}
            {picked && <span className="absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-full border-2 border-card bg-success text-card animate-in zoom-in-50 fade-in" aria-hidden="true"><Check className="size-3.5" strokeWidth={3.5} /></span>}
          </button>;
        })}
      </div>
      {done && <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-muted/95 animate-in fade-in zoom-in-95" role="status">
        <span className="flex size-14 items-center justify-center rounded-full bg-brand text-brand-foreground"><Check className="size-8" aria-hidden="true" /></span>
        <span className="mt-2 text-sm font-semibold">Verificado! Abrindo sua esteira…</span>
      </div>}
    </div>
    <p className="mt-2 min-h-5 text-xs text-destructive" aria-live="polite">{wrong ? "Ordem incorreta, tente de novo." : ""}</p>
  </section>;
}
