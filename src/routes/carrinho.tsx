import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ChevronRight, Check, ShieldCheck, X } from "lucide-react";
import { currency } from "@/data/products";
import { useCart } from "@/lib/cart";
import { usePresence } from "@/lib/analytics";
import { useEditorPreviewVersion } from "@/lib/editor-preview";
import { trackInitiateCheckout } from "@/lib/tiktok";
import truckTeal from "@/assets/truck-teal.png";
import ticketImg from "@/assets/ticket.png";
import cartEmpty from "@/assets/cart-empty.png";
import { reconcileCartSelection } from "@/lib/cart-selection";

export const Route = createFileRoute("/carrinho")({
  head: () => ({
    meta: [
      { title: "Carrinho — Lar Achadinhos" },
      {
        name: "description",
        content: "Confira os itens do seu carrinho, ajuste as quantidades e finalize a compra.",
      },
      { property: "og:title", content: "Carrinho — Lar Achadinhos" },
      {
        property: "og:description",
        content: "Confira os itens do seu carrinho e finalize a compra com frete grátis.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CartPage,
});

function Checkbox({ checked, onClick, label }: { checked: boolean; onClick: () => void; label: string }) {
  return (
    <span
      role="checkbox"
      aria-label={label}
      aria-checked={checked}
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); }
      }}
      className={`grid h-[22px] w-[22px] shrink-0 cursor-pointer place-items-center rounded-full border-2 ${
        checked ? "border-brand bg-brand" : "border-border bg-background"
      }`}
    >
      {checked && <Check className="h-3 w-3 text-brand-foreground" strokeWidth={3} />}
    </span>
  );
}

function CartPage() {
  useEditorPreviewVersion();
  usePresence("carrinho");
  const {
    cartItems: items,
    loaded,
    cartCount: count,
    removeItem,
    setQuantity,
    retainItems,
    endDirectPurchase,
  } = useCart();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string[]>([]);
  const previousItemIds = useRef<string[]>([]);

  // Ao abrir o carrinho, o pedido volta a ser o do carrinho (encerra "Comprar agora").
  useEffect(() => {
    endDirectPurchase();
  }, [endDirectPurchase]);

  useEffect(() => {
    const ids = items.map((item) => item.id);
    const previousIds = previousItemIds.current;
    previousItemIds.current = ids;
    setSelected((prev) => reconcileCartSelection(prev, previousIds, ids));
  }, [items]);

  const isOn = (id: string) => selected.includes(id);
  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const allOn = items.length > 0 && selected.length === items.length;
  const toggleAll = () => setSelected(allOn ? [] : items.map((i) => i.id));

  const total = items
    .filter((i) => isOn(i.id))
    .reduce((acc, i) => acc + i.price * i.quantity, 0);
  const selectedCount = items
    .filter((i) => isOn(i.id))
    .reduce((acc, i) => acc + i.quantity, 0);

  return (
    <div className="min-h-screen bg-muted/60">
      <div className="mx-auto max-w-md bg-muted/40 pb-28">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background px-3 py-3">
          <Link to="/loja" aria-label="Voltar">
            <ChevronRight className="h-5 w-5 rotate-180" />
          </Link>
          <h1 className="text-base font-bold">Carrinho ({count})</h1>
        </header>

        {!loaded ? <div role="status" aria-label="Carregando carrinho" className="h-48 animate-pulse bg-muted" /> : items.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <img src={cartEmpty} alt="" className="mx-auto h-24 w-auto object-contain opacity-90" />
            <p className="mt-4 text-sm font-semibold">Seu carrinho está vazio</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Adicione produtos para continuar comprando.
            </p>
            <Link
              to="/loja"
              className="mt-6 inline-block rounded-full bg-brand px-8 py-3 text-sm font-bold text-brand-foreground"
            >
              Ver produtos
            </Link>
          </div>
        ) : (
          <main className="px-3 pt-3">
            <div className="-mx-3 mb-3.5 flex items-center gap-2.5 border-y-[1.5px] border-teal-banner-border bg-teal-banner px-4 py-2.5">
              <img src={truckTeal} alt="" className="h-5 w-[30px] shrink-0 object-contain" />
              <span className="text-[13px] font-semibold text-teal-fg">
                Frete grátis em todos os produtos
              </span>
            </div>

            {items.map((item) => (
              <section
                key={item.id}
                className="mb-3 overflow-hidden rounded-2xl bg-background shadow-sm"
              >
                <div className="flex items-center gap-2 border-b border-muted px-3.5 pb-2.5 pt-3">
                  <Checkbox label={`Selecionar ${item.title}`} checked={isOn(item.id)} onClick={() => toggle(item.id)} />
                  <span className="flex-1 truncate text-sm font-bold">
                    {item.title.split(" ").slice(0, 3).join(" ")}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </div>

                <div className="mx-3.5 my-2.5 flex items-center gap-2.5 rounded-2xl border-[1.5px] border-teal-border bg-teal-soft px-3.5 py-2.5">
                  <img src={truckTeal} alt="" className="h-4 w-[26px] shrink-0 object-contain" />
                  <span className="flex-1 text-xs font-medium leading-relaxed text-teal-fg">
                    Você economizou no frete com frete grátis!
                  </span>
                </div>

                <div className="flex items-start gap-2.5 border-t border-muted px-3.5 py-2.5">
                  {item.image ? <img
                    src={item.image}
                    alt={item.title}
                    className="h-20 w-20 min-w-20 rounded-lg bg-muted object-contain"
                  /> : <span className="grid h-20 w-20 min-w-20 place-items-center rounded-lg bg-muted"><ShieldCheck className="size-9 text-brand" aria-label="Garantia estendida" /></span>}
                  <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="line-clamp-2 text-[13px] font-medium leading-snug">
                        {item.title}
                      </span>
                      <button
                        aria-label="Remover"
                        className="p-0.5 text-muted-foreground"
                        onClick={() => removeItem(item.id)}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-[5px]">
                      <span className="text-[18px] font-extrabold leading-none text-brand">
                        {currency(item.price)}
                      </span>
                      {item.originalPrice > item.price && <>
                        <img src={ticketImg} alt="" className="h-3.5 w-3.5 object-contain" />
                        <span className="text-[11px] text-muted-foreground line-through">
                          {currency(item.originalPrice)}
                        </span>
                        <span className="rounded-[3px] bg-brand px-1.5 py-px text-[10px] font-bold text-brand-foreground">
                          -{Math.round((1 - item.price / item.originalPrice) * 100)}%
                        </span>
                      </>}
                    </div>
                    <div className="mt-1.5 flex items-center self-end overflow-hidden rounded-lg border border-border">
                      <button
                        aria-label="Diminuir"
                        className="grid h-[30px] w-[30px] place-items-center text-lg font-light"
                        onClick={() => setQuantity(item.id, item.quantity - 1)}
                      >
                        −
                      </button>
                      <span className="grid h-[30px] w-[30px] place-items-center border-x border-border text-[13px] font-bold">
                        {item.quantity}
                      </span>
                      <button
                        aria-label="Aumentar"
                        disabled={item.quantity >= 99}
                        className="grid h-[30px] w-[30px] place-items-center text-lg font-light"
                        onClick={() => setQuantity(item.id, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            ))}

            <section className="mt-2.5 rounded-2xl border border-protect-border bg-protect-bg px-4 py-3.5">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-sm font-bold text-protect-fg">Proteção do cliente</span>
                <ChevronRight className="h-4 w-4 text-protect-fg" />
              </div>
              <ul className="grid grid-cols-2 gap-x-2 gap-y-[7px]">
                {[
                  "Devolução gratuita",
                  "Reembolso se algo der errado",
                  "Pagamento 100% seguro",
                  "Envio dentro do prazo",
                ].map((t) => (
                  <li key={t} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="shrink-0 text-[13px] font-bold text-protect-fg">✓</span>
                    {t}
                  </li>
                ))}
              </ul>
            </section>
          </main>
        )}

        {items.length > 0 && (
          <footer className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-border bg-background px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex shrink-0 items-center gap-1.5">
                <Checkbox label="Selecionar todos os produtos" checked={allOn} onClick={toggleAll} />
                <span className="text-xs font-semibold">Tudo</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[20px] font-extrabold leading-none text-brand">
                  {currency(total)}
                </div>
                <div className="text-[11px] font-semibold text-teal-strong">Frete grátis</div>
              </div>
              <button
                className="shrink-0 whitespace-nowrap rounded-full bg-brand px-5 py-3 text-sm font-bold text-brand-foreground disabled:opacity-50"
                disabled={selectedCount === 0}
                onClick={async () => {
                  const selectedItems = items.filter((item) => isOn(item.id));
                  retainItems(selected);
                  void trackInitiateCheckout(
                    selectedItems.map((i) => ({
                      id: i.id,
                      title: i.title,
                      price: i.price,
                      quantity: i.quantity,
                    })),
                  ).catch(() => {});
                  try {
                    await navigate({ to: "/checkout", search: (prev) => prev });
                  } catch {
                    window.location.assign(`/checkout${window.location.search}`);
                  }
                }}
              >
                Finalizar compra ({selectedCount})
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
