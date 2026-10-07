import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/verificar")({
  head: () => ({
    links: [{ rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&display=swap" }],
    meta: [
      { title: "Confirmação de acesso — Mania De Enxoval" },
      { name: "description", content: "Confirme para continuar à loja oficial Mania De Enxoval." },
      { property: "og:title", content: "Confirmação de acesso — Mania De Enxoval" },
      { property: "og:description", content: "Confirme para continuar à loja oficial Mania De Enxoval." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Verificar,
});

function Verificar() {
  const [state, setState] = useState<"idle" | "checking" | "done">("idle");

  const confirmar = () => {
    if (state !== "idle") return;
    // Open on the user gesture so browsers do not block the new tab.
    const destination = `/${window.location.search}${window.location.hash}`;
    const next = window.open(destination, "_blank");
    setState("done");
    if (next) next.opener = null;
    else window.location.assign(destination);
  };

  return (
    <div className="flex min-h-screen items-center justify-center verification-reference bg-background px-4 py-8 text-foreground sm:px-6">
      <main className="w-full max-w-[525px]">
        <section className="verification-card overflow-hidden border border-border bg-card">
          <div className="px-6 pb-9 pt-10 sm:px-11 sm:pb-10 sm:pt-12">
            <div className="mx-auto flex size-[84px] items-center justify-center verification-icon rounded-3xl border border-primary/15 bg-accent">
              <span className="flex size-[60px] items-center justify-center verification-shield rounded-2xl bg-primary text-primary-foreground">
                <svg className="size-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 3.75c2.1 1.55 4.42 2.36 6.75 2.47v5.03c0 4.38-2.69 7.54-6.75 9-4.06-1.46-6.75-4.62-6.75-9V6.22C7.58 6.11 9.9 5.3 12 3.75Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m9.25 12 1.75 1.75 3.75-4" />
                </svg>
              </span>
            </div>
            <header className="mx-auto mt-8 max-w-[390px] text-center">
              <h1 className="font-display text-[29px] font-bold leading-[1.16] sm:text-[34px]">
                Confirme antes de<br />continuar
              </h1>
              <p className="mt-5 text-[15px] leading-relaxed text-muted-foreground sm:text-[17px]">
                Precisamos de uma rápida confirmação antes de continuar para a loja.
              </p>
            </header>
            <Button
              type="button"
              onClick={confirmar}
              disabled={state !== "idle"}
              aria-label="Confirmar e continuar para a loja"
              variant="ghost"
              className="group mt-9 flex h-auto min-h-[104px] w-full items-center justify-between gap-4 whitespace-normal rounded-2xl border border-border bg-secondary/45 p-4 text-left font-normal shadow-sm transition duration-300 hover:border-primary/50 hover:bg-accent/50 hover:text-foreground focus-visible:ring-2 active:scale-[0.98] disabled:cursor-wait disabled:opacity-80 motion-reduce:transition-none sm:px-6 sm:py-5 [&_svg]:size-6"
            >
              <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-2xl border-2 border-input bg-secondary transition-colors group-hover:border-primary">
                  {state === "idle" && <span className="size-1.5 rounded-full bg-primary opacity-0 transition-opacity group-hover:opacity-100" />}
                  {state === "checking" && (
                    <span className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  )}
                  {state === "done" && (
                    <svg className="size-5 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="m5 12 4 4 10-10" />
                    </svg>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-base font-semibold leading-tight">
                    {state === "idle" ? "Confirmar e continuar" : state === "checking" ? "Verificando..." : "Confirmado!"}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground sm:text-sm">
                    Abre a loja em uma nova aba
                  </span>
                </span>
              </div>
              <span className="flex shrink-0 flex-col items-center gap-1 text-center opacity-80">
                <svg className="size-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span className="text-[9px] font-bold uppercase leading-tight text-primary sm:text-[10px]">Próximo<br />passo</span>
              </span>
            </Button>
            <p className="mx-auto mt-8 max-w-[340px] text-center text-[13px] leading-relaxed text-muted-foreground sm:text-sm">
              Esta confirmação permite continuar para a página da loja.
            </p>
          </div>
          <footer className="border-t border-border bg-secondary/55 px-6 py-5">
            <p className="text-center text-xs font-medium text-muted-foreground sm:text-[13px]">
              Confirmação de acesso • Navegação para a loja
            </p>
          </footer>
        </section>
      </main>
    </div>
  );
}
