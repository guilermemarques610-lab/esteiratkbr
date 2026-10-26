import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Circle, Heart, Home, Moon, Star, Triangle, ShieldCheck, Hand, ShoppingBag, Ticket, Truck } from "lucide-react";
import { logStoreEvent } from "@/lib/analytics";
import { currency, products } from "@/data/products";
import { StoreLogo } from "@/components/store/StoreLogo";
import { Button } from "@/components/ui/button";
import { StoreInfoDialog } from "@/components/store/StoreInfoDialog";
import tagEstrela from "@/assets/tag-loja.png";

export const Route = createFileRoute("/verificar")({
  head: () => ({
    meta: [
      { title: "Confirmação de acesso — Lar Achadinhos" },
      { name: "description", content: "Continue para a Lar Achadinhos e confira os produtos e ofertas da loja." },
      { property: "og:title", content: "Confirmação de acesso — Lar Achadinhos" },
      { property: "og:description", content: "Continue para a Lar Achadinhos e confira os produtos e ofertas da loja." },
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
  const [following, setFollowing] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  useEffect(() => { void logStoreEvent("VerificationView"); }, []);

  const tiles = [decoys[0], decoys[1], decoys[2], decoys[3], null, decoys[4]];

  return (
    <div className="verification-offer min-h-screen bg-muted/60 text-foreground">
      <main className="mx-auto min-h-screen w-full max-w-md bg-background">
        <div className="store-header-background px-3 pb-4 pt-5">
          <header className="flex items-center justify-between pb-4 text-store-header-foreground">
            <span className="flex items-center gap-1.5 text-xs font-semibold"><ShieldCheck className="size-4" /> Confirmação de acesso</span>
            <ShoppingBag className="size-5" aria-label="Sacola" />
          </header>
          <div className="flex flex-wrap items-center justify-between gap-1 pb-2 text-[11px] text-store-header-foreground">
            <span className="flex items-center gap-1 font-bold"><BadgeCheck className="size-3.5" /> Oficial</span>
            <span>Devoluções gratuitas · Frete grátis</span>
          </div>
          <div className="rounded-lg bg-card p-3">
            <div className="flex items-center gap-3">
              <StoreLogo />
              <div className="min-w-0 flex-1">
                <h1 className="text-lg font-bold leading-tight">Lar Achadinhos</h1>
                <p className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground"><img src={tagEstrela} alt="Loja Estrela" className="h-[15px] w-auto" /> Loja verificada</p>
              </div>
              <div className="flex shrink-0 flex-col gap-1.5">
                <Button size="sm" variant={following ? "secondary" : "default"} aria-pressed={following} className="rounded-full px-4" onClick={() => setFollowing((value) => !value)}>{following ? "Seguindo" : "Seguir"}</Button>
                <Button variant="outline" size="sm" className="rounded-full px-3" onClick={() => setInfoOpen(true)}>Mensagem</Button>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-md border border-teal-border bg-teal-soft p-2.5">
              <Truck className="size-5 shrink-0 text-teal-fg" />
              <div className="min-w-0 flex-1"><p className="text-xs font-bold">Cupom de envio <span className="text-teal-fg">x7</span></p><p className="text-[11px] text-muted-foreground">Em pedidos acima de R$ 59</p></div>
              <Ticket className="size-5 shrink-0 text-teal-fg" />
            </div>
          </div>
        </div>
        <section aria-labelledby="verification-title" className="px-5 pb-5 pt-5 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-soft-foreground">
              <ShieldCheck className="size-4" /> Verificação de acesso
            </span>
            <h2 id="verification-title" className="mt-3 text-2xl font-bold leading-tight">
              Toque na <span className="text-brand-soft-foreground">estrela</span>
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Para continuar para a Lar Achadinhos.</p>

            <div key={wrong} className={`mt-5 grid grid-cols-3 gap-3 ${wrong ? "verify-shake" : ""}`}>
              {tiles.map((tile, i) =>
                tile ? (
                  <Button key={i} type="button" variant="secondary" aria-label={tile.label}
                    onClick={() => setWrong((w) => w + 1)}
                    className="h-auto aspect-square rounded-lg border border-border bg-muted/60 text-muted-foreground transition active:scale-95 [&_svg]:size-8">
                    <tile.Icon />
                  </Button>
                ) : (
                  <a key={i} href={destination} target="_blank" rel="noopener noreferrer"
                    aria-label="Estrela — confirmar e entrar na loja"
                    onClick={(event) => {
                      if (Date.now() - lastClick.current < 700) { event.preventDefault(); return; }
                      lastClick.current = Date.now();
                      event.currentTarget.href = `/${window.location.search}${window.location.hash}`;
                      void logStoreEvent("VerificationContinue");
                    }}
                     className="verify-target relative flex aspect-square items-center justify-center rounded-lg border-2 border-brand bg-brand-soft text-brand-soft-foreground ring-4 ring-brand/25 transition active:scale-95">
                    <Star className="size-10 fill-current" />
                    <Hand className="absolute -bottom-2 -right-2 size-7 rotate-[-20deg] fill-card text-foreground" />
                  </a>
                ),
              )}
            </div>

             <p role="status" aria-live="polite" className={`mt-4 min-h-4 text-xs ${wrong ? "font-semibold text-brand-soft-foreground" : "text-muted-foreground"}`}>
               {wrong ? "Toque na estrela destacada para continuar." : "A loja abre em uma nova aba."}
            </p>
        </section>
        <section aria-label="Produtos da Lar Achadinhos" className="border-t border-border px-3 py-4">
          <h2 className="mb-3 text-sm font-bold">Achadinhos da loja</h2>
          <div className="grid grid-cols-3 gap-2">{products.slice(0, 3).map((item) => <div key={item.id} className="min-w-0"><img src={item.images[0]} alt={item.title} width={120} height={120} loading="lazy" decoding="async" className="aspect-square w-full rounded-md border border-border object-contain" /><p className="mt-1 line-clamp-2 text-[11px] leading-snug">{item.title}</p><p className="mt-1 text-sm font-bold text-brand-soft-foreground">{currency(item.price)}</p></div>)}</div>
        </section>
        <footer className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground">Lar Achadinhos</footer>
      </main>
      {infoOpen && <StoreInfoDialog title="Atendimento" onClose={() => setInfoOpen(false)} />}
    </div>
  );
}
