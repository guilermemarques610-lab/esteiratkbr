import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Check, ShieldCheck, ShoppingBag } from "lucide-react";
import { logStoreEvent } from "@/lib/analytics";
import { StoreLogo } from "@/components/store/StoreLogo";
import { verificationDestination } from "@/lib/verification-destination";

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
        <p className="mt-4 text-sm font-medium">Esteira Elétrica Ergométrica Dobrável</p>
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
  useEffect(() => { setTarget(pickSequence()); }, []);

  const tap = (emoji: string) => {
    if (done || Date.now() - lastTap.current < 250) return;
    lastTap.current = Date.now();
    if (emoji !== target[step]) {
      setWrong(emoji); setStep(0);
      window.setTimeout(() => setWrong(null), 450);
      return;
    }
    if (step < 2) { setStep(step + 1); return; }
    setDone(true);
    void logStoreEvent("VerificationContinue");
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
    <div className="relative mt-3 rounded-2xl border border-border bg-brand-soft/60 p-3">
      <div className="grid grid-cols-3 gap-3">
        {EMOJIS.map((e) => <button key={e} type="button" onClick={() => tap(e)} disabled={done} aria-label={`Emoji ${e}`}
          className={`mx-auto flex aspect-square w-full max-w-20 touch-manipulation items-center justify-center rounded-full bg-card text-3xl shadow-md transition-transform duration-150 active:scale-90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring ${wrong === e ? "animate-pulse ring-2 ring-destructive" : ""}`}>{e}</button>)}
      </div>
      {done && <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-card/95 animate-in fade-in zoom-in-95" role="status">
        <span className="flex size-14 items-center justify-center rounded-full bg-brand text-primary-foreground"><Check className="size-8" aria-hidden="true" /></span>
        <span className="mt-2 text-sm font-semibold">Verificado! Abrindo sua esteira…</span>
      </div>}
    </div>
    <p className="mt-2 min-h-5 text-xs text-destructive" aria-live="polite">{wrong ? "Ordem incorreta, tente de novo." : ""}</p>
  </section>;
}
