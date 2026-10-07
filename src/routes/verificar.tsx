import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/verificar")({
  head: () => ({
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
    setState("checking");
    setTimeout(() => {
      setState("done");
      // mantém ttclid / utm_* para o rastreio do anúncio
      const q = window.location.search;
      setTimeout(() => window.location.assign(`/${q}`), 350);
    }, 700);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 py-8 text-foreground">
      <main className="w-full max-w-[525px]">
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
          <div className="px-6 pb-9 pt-10 sm:px-11">
            <div className="mx-auto flex size-[84px] items-center justify-center rounded-2xl border border-brand/20 bg-brand-soft">
              <span className="flex size-[60px] items-center justify-center rounded-xl bg-brand text-brand-foreground shadow-lg">
                <svg className="size-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 3.75c2.1 1.55 4.42 2.36 6.75 2.47v5.03c0 4.38-2.69 7.54-6.75 9-4.06-1.46-6.75-4.62-6.75-9V6.22C7.58 6.11 9.9 5.3 12 3.75Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m9.25 12 1.75 1.75 3.75-4" />
                </svg>
              </span>
            </div>
            <header className="mx-auto mt-8 max-w-[390px] text-center">
              <h1 className="font-display text-[29px] font-bold leading-[1.16] sm:text-[34px]">
                Confirme antes de continuar
              </h1>
              <p className="mt-5 text-[15px] leading-relaxed text-muted-foreground sm:text-[17px]">
                Precisamos de uma rápida confirmação antes de continuar para a loja.
              </p>
            </header>
            <button
              type="button"
              onClick={confirmar}
              disabled={state !== "idle"}
              aria-label="Confirmar e continuar para a loja"
              className="group mt-9 flex min-h-[104px] w-full items-center justify-between gap-4 rounded-xl border-2 border-brand/40 bg-brand-soft/60 p-4 text-left shadow-sm transition active:scale-[0.98] disabled:cursor-wait sm:px-6"
            >
              <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border-2 border-brand bg-card">
                  {state === "checking" && (
                    <span className="size-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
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
                    Toque aqui para abrir a loja
                  </span>
                </span>
              </div>
              <span className="flex shrink-0 flex-col items-center gap-1 text-center">
                <svg className="size-6 text-brand" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span className="text-[10px] font-bold uppercase leading-tight text-brand">Próximo<br />passo</span>
              </span>
            </button>
            <p className="mx-auto mt-8 max-w-[340px] text-center text-[13px] leading-relaxed text-muted-foreground">
              Esta confirmação permite continuar para a página da loja.
            </p>
          </div>
          <footer className="border-t border-border bg-muted px-6 py-5">
            <p className="text-center text-xs font-medium text-muted-foreground">
              Confirmação de acesso • Mania De Enxoval
            </p>
          </footer>
        </section>
      </main>
    </div>
  );
}
