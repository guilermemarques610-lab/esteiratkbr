import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { currency } from "@/data/products";
import { useCart } from "@/lib/cart";
import { readCheckoutAddress } from "@/lib/checkout-address";
import { paidOrderTrackingHash, readLastOrder, readPaidOrders, type LastOrder } from "@/lib/last-order";
import { logStoreEvent } from "@/lib/analytics";
import { StoreLogo } from "@/components/store/StoreLogo";
import { Button } from "@/components/ui/button";
import { ArrowRight, PackageSearch, Sparkles } from "lucide-react";

export const Route = createFileRoute("/obrigado")({
  head: () => ({
    meta: [
      { title: "Pedido confirmado — Lar Achadinhos" },
      {
        name: "description",
        content: "Você recebe o código de rastreio e todos os detalhes da compra por e-mail.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Pedido confirmado — Lar Achadinhos" },
      {
        property: "og:description",
        content: "Seu código de rastreio e os detalhes da compra chegam direto no seu e-mail.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ObrigadoPage,
});

function ObrigadoPage() {
  const hydrated = useHydrated();
  const { items, subtotal } = useCart();
  const [order, setOrder] = useState<LastOrder | null>(null);
  const [email, setEmail] = useState("");
  const [paidOrders, setPaidOrders] = useState<LastOrder[]>([]);

  useEffect(() => {
    if (!hydrated) return;
    setOrder(readLastOrder());
    setPaidOrders(readPaidOrders());
    setEmail(readLastOrder()?.email || readCheckoutAddress()?.email || "");
    void logStoreEvent("Obrigado:aberto");
  }, [hydrated]);

  const total = order?.total ?? subtotal;
  const boughtItems = order?.items ?? items;

  return (
    <div className="min-h-screen bg-page px-4 py-8">
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center justify-center gap-2 pb-4">
          <StoreLogo className="size-7" />
          <span className="text-sm font-bold">Lar Achadinhos</span>
        </div>

        <section className="rounded-2xl bg-background p-6 text-center shadow-sm">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-success text-background">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </span>

          <h1 className="mt-4 text-2xl font-extrabold leading-tight">Pedido confirmado! 🎉</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Você recebe o <strong className="text-foreground">código de rastreio</strong> e todos os
            detalhes da compra por e-mail.
            <strong className="mt-1 block text-foreground">
              Confira seu e-mail e também a caixa de spam.
            </strong>
          </p>

          {email ? (
            <p className="mt-3 inline-block rounded-full bg-page px-3 py-1.5 text-[12px] font-bold">
              ✉️ {email}
            </p>
          ) : null}

          {order ? (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Pedido {order.id.slice(0, 8).toUpperCase()}
            </p>
          ) : null}

          {boughtItems.length > 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-border p-4 text-left">
              <p className="text-[13px] font-bold">Itens do pedido</p>
              <ul className="mt-2 space-y-1">
                {boughtItems.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3 text-[12px]">
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">
                      {item.title} × {item.quantity}
                    </span>
                    <span className="font-semibold">{currency(item.price * item.quantity)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex items-center justify-between border-t border-border pt-2 text-[13px] font-bold">
                <span>Total pago</span>
                <span>{currency(total)}</span>
              </div>
              <p className="mt-1 text-[12px] font-semibold text-success">
                <span className="mr-1.5 inline-block size-2 rounded-full bg-success align-middle" />
                Frete grátis
              </p>
            </div>
          ) : null}

          <div className="mt-6 border-t border-border pt-5">
            <p className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase text-brand">
              <Sparkles className="size-4 shrink-0" aria-hidden="true" /> Oferta especial pós-compra
            </p>
            <h2 className="mt-2 text-xl font-extrabold leading-snug text-foreground">
              Sua compra está confirmada. Sua próxima oferta está aqui!
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Preparamos ofertas imperdíveis pra você. <strong className="text-foreground">Confira agora, antes de sair desta página!</strong>
            </p>
          <Button asChild className="mt-4 min-h-14 h-auto w-full whitespace-normal rounded-full bg-brand px-4 py-4 text-base font-extrabold text-brand-foreground shadow-md transition-transform hover:-translate-y-0.5 motion-reduce:transform-none">
            <Link to="/upsell" search={previous => previous}><span>Quero ver minha oferta agora!</span><ArrowRight className="size-5 shrink-0" /></Link>
          </Button>
          </div>
          {paidOrders.filter(previous => previous.id !== order?.id && paidOrderTrackingHash(previous)).map(previous => {
            const hash = paidOrderTrackingHash(previous);
            if (!hash) return null;
            return <Button key={previous.id} asChild variant="outline" className="mt-2 h-auto w-full whitespace-normal py-3 text-xs">
              <a href={`/rastreio#${hash}`}><PackageSearch className="size-4 shrink-0" />Acompanhar {previous.items?.[0]?.title || `pedido ${previous.id.slice(0, 8).toUpperCase()}`}</a>
            </Button>;
          })}
        </section>
      </div>
    </div>
  );
}
