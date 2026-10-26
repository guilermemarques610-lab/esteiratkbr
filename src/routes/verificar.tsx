import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Circle, Heart, Home, Moon, Star, Triangle, Hand, ShoppingBag } from "lucide-react";
import { logStoreEvent } from "@/lib/analytics";
import { StoreLogo } from "@/components/store/StoreLogo";
import { Button } from "@/components/ui/button";
import { verificationDestination } from "@/lib/verification-destination";

export const Route = createFileRoute("/verificar")({
  head: () => ({
    meta: [
      { title: "Acesso à loja — Lar Achadinhos" },
      { name: "description", content: "Acesse a loja Lar Achadinhos para conferir os produtos e ofertas." },
      { property: "og:title", content: "Acesso à loja — Lar Achadinhos" },
      { property: "og:description", content: "Acesse a loja Lar Achadinhos para conferir os produtos e ofertas." },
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
  const [wrong, setWrong] = useState(0);
  useEffect(() => { void logStoreEvent("VerificationView"); }, []);
  const tiles = [
    { Icon: Circle, label: "círculo" },
    { Icon: Home, label: "casa" },
    { Icon: Heart, label: "coração" },
    { Icon: Triangle, label: "triângulo" },
    null,
    { Icon: Moon, label: "lua" },
  ];

  return <div className="verification-offer flex min-h-screen flex-col bg-background text-foreground">
    <header className="store-header-background px-5 py-4 text-store-header-foreground">
      <div className="mx-auto flex w-full max-w-sm items-center justify-between"><span className="text-sm font-semibold">Lar Achadinhos</span><ShoppingBag className="size-5" aria-hidden="true" /></div>
    </header>
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-6 py-8 text-center">
      <StoreLogo className="size-16" />
      <h1 className="mt-4 text-xl font-bold">Verificação humana</h1>
      <p className="mt-2 text-sm text-muted-foreground">Toque no ícone de uma <span className="font-semibold text-brand-soft-foreground">estrela</span> para verificar se você é humano.</p>

      <div key={wrong} className={`mt-6 grid w-full grid-cols-3 gap-3 ${wrong ? "verify-shake" : ""}`}>
        {tiles.map((tile, index) => tile ? <Button key={index} variant="secondary" aria-label={tile.label} onClick={() => setWrong((value) => value + 1)} className="h-auto aspect-square rounded-lg border border-border bg-muted/60 text-muted-foreground active:scale-95 [&_svg]:size-7"><tile.Icon /></Button> :
          <a key={index} href={destination} target="_blank" rel="noopener noreferrer" aria-label="Estrela — confirmar e entrar na loja"
            onClick={(event) => {
              if (Date.now() - lastClick.current < 700) { event.preventDefault(); return; }
              lastClick.current = Date.now();
              event.currentTarget.href = verificationDestination(window.location.search, window.location.hash);
              void logStoreEvent("VerificationContinue");
            }} className="verify-target relative flex aspect-square items-center justify-center rounded-lg border-2 border-brand bg-brand-soft text-brand-soft-foreground ring-4 ring-brand/25 active:scale-95">
            <Star className="size-9 fill-current" /><Hand className="absolute -bottom-2 -right-2 size-6 rotate-[-20deg] fill-card text-foreground" />
          </a>)}
      </div>
      <p role="status" aria-live="polite" className={`mt-4 min-h-8 text-sm font-semibold ${wrong ? "text-brand-soft-foreground" : "text-foreground"}`}>{wrong ? "Toque na estrela destacada para verificar que você é humano." : <>Clique na estrela para ir direto ver o seu produto. <span className="block text-xs font-normal text-muted-foreground">A loja abre em uma nova aba.</span></>}</p>
    </main>
    <footer className="border-t border-border px-5 py-4 text-center text-xs text-muted-foreground">Lar Achadinhos</footer>
  </div>;
}