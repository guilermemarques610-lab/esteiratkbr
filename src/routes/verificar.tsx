import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Circle, Heart, Home, Moon, Square, Star, Triangle, ShieldCheck, Hand } from "lucide-react";
import { logStoreEvent } from "@/lib/analytics";
import { currency, product } from "@/data/products";
import { StoreLogo } from "@/components/store/StoreLogo";

export const Route = createFileRoute("/verificar")({
  head: () => ({
    links: [{ rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&display=swap" }],
    meta: [
      { title: "Verificação rápida — Lar Achadinhos" },
      { name: "description", content: "Toque na estrela para confirmar que você é humano e ver sua oferta." },
      { property: "og:title", content: "Verificação rápida — Lar Achadinhos" },
      { property: "og:description", content: "Toque na estrela para confirmar que você é humano e ver sua oferta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Verificar,
});

const decoys = [
  { Icon: Circle, label: "círculo" },
  { Icon: Home, label: "casa" },
  { Icon: Heart, label: "coração" },
  { Icon: Triangle, label: "triângulo" },
  { Icon: Moon, label: "lua" },
];

function Verificar() {
  const destination = useRouterState({ select: (state) => `/${state.location.searchStr}${state.location.hash ? `#${state.location.hash}` : ""}` });
  const lastClick = useRef(0);
  const [wrong, setWrong] = useState(0);
  useEffect(() => { void logStoreEvent("VerificationView"); }, []);

  const tiles = [decoys[0], decoys[1], decoys[2], decoys[3], null, decoys[4]];

  return (
    <div className="verification-offer flex min-h-screen items-center justify-center bg-background px-4 py-6 text-foreground">
      <main className="w-full max-w-[420px]">
        <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-lg">
          <div className="flex items-center gap-3 bg-accent/60 p-3">
            <img src={product.images[0]} alt={product.title} className="size-16 shrink-0 rounded-xl border border-border bg-card object-cover" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">Sua oferta está reservada</p>
              <p className="line-clamp-1 text-sm font-semibold">{product.title}</p>
              <p className="text-sm"><span className="font-display text-lg font-bold text-primary">{currency(product.price)}</span> <span className="text-xs text-muted-foreground line-through">{currency(product.originalPrice)}</span></p>
            </div>
          </div>

          <div className="px-5 pb-6 pt-6 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">
              <ShieldCheck className="size-4" /> Verificação de robô
            </span>
            <h1 className="mt-3 font-display text-2xl font-bold leading-tight">
              Toque na <span className="text-primary">estrela</span> ⭐
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">Confirme que você é humano e veja seu produto.</p>

            <div key={wrong} className={`mt-5 grid grid-cols-3 gap-3 ${wrong ? "verify-shake" : ""}`}>
              {tiles.map((tile, i) =>
                tile ? (
                  <button key={i} type="button" aria-label={tile.label}
                    onClick={() => setWrong((w) => w + 1)}
                    className="flex aspect-square items-center justify-center rounded-2xl border border-border bg-secondary text-muted-foreground transition active:scale-95">
                    <tile.Icon className="size-8" />
                  </button>
                ) : (
                  <a key={i} href={destination} target="_blank" rel="noopener noreferrer"
                    aria-label="Estrela — confirmar e ver o produto"
                    onClick={(event) => {
                      if (Date.now() - lastClick.current < 700) { event.preventDefault(); return; }
                      lastClick.current = Date.now();
                      event.currentTarget.href = `/${window.location.search}${window.location.hash}`;
                      void logStoreEvent("VerificationContinue");
                    }}
                    className="verify-target relative flex aspect-square items-center justify-center rounded-2xl border-2 border-primary bg-accent text-primary ring-4 ring-primary/25 transition active:scale-95">
                    <Star className="size-10 fill-current" />
                    <Hand className="absolute -bottom-2 -right-2 size-7 rotate-[-20deg] fill-card text-foreground" />
                  </a>
                ),
              )}
            </div>

            <p className={`mt-4 text-xs ${wrong ? "font-semibold text-primary" : "text-muted-foreground"}`}>
              {wrong ? "Quase! Toque na estrela destacada ⭐" : "Leva só 1 segundo • Abre a página oficial"}
            </p>
          </div>
          <footer className="flex items-center justify-center gap-2 border-t border-border bg-secondary px-5 py-3">
            <StoreLogo className="size-10" />
            <p className="text-center text-xs font-medium text-muted-foreground">Lar Achadinhos • Loja segura</p>
          </footer>
        </section>
      </main>
    </div>
  );
}
