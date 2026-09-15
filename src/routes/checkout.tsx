import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, CreditCard, MapPin, QrCode, Shield, Ticket, Truck, X } from "lucide-react";
import { currency, product } from "@/data/products";
import { useCart } from "@/lib/cart";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Finalizar compra — Minha Loja Oficial" },
      { name: "description", content: "Revise seu pedido, endereço e pagamento." },
      { property: "og:title", content: "Finalizar compra — Minha Loja Oficial" },
      { property: "og:description", content: "Revise seu pedido, endereço e pagamento." },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const navigate = useNavigate();
  const [payment, setPayment] = useState<"pix" | "card" | "boleto">("pix");
  const [shipping, setShipping] = useState<"free" | "express">("free");
  const [placed, setPlaced] = useState(false);

  const shippingCost = shipping === "free" ? 0 : product.shippingFee;
  const pixDiscount = payment === "pix" ? subtotal * 0.08 : 0;
  const total = subtotal + shippingCost - pixDiscount;

  if (placed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/60 px-4">
        <div className="w-full max-w-md rounded-2xl bg-background p-8 text-center shadow-sm">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/15">
            <Shield className="h-8 w-8 text-success" />
          </span>
          <h1 className="mt-4 text-lg font-bold">Pedido realizado!</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Obrigado pela compra. Você receberá as atualizações do pedido por e-mail.
          </p>
          <Link
            to="/"
            className="mt-6 block rounded-full bg-brand py-3 text-sm font-bold text-brand-foreground"
          >
            Voltar à loja
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/60">
      <div className="mx-auto max-w-md bg-background pb-32 shadow-sm">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background px-3 py-3">
          <Link to="/" aria-label="Voltar">
            <ChevronRight className="h-5 w-5 rotate-180" />
          </Link>
          <h1 className="text-base font-bold">Finalizar compra</h1>
        </header>

        {/* Endereço */}
        <section className="border-b border-border px-4 py-4">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <MapPin className="h-4 w-4" /> Endereço de entrega
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <input placeholder="Nome completo" className="col-span-2 rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-ring" />
            <input placeholder="CEP" className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-ring" />
            <input placeholder="Telefone" className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-ring" />
            <input placeholder="Endereço e número" className="col-span-2 rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-ring" />
            <input placeholder="Cidade" className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-ring" />
            <input placeholder="Estado" className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-ring" />
          </div>
        </section>

        {/* Itens */}
        <section className="border-b border-border px-4 py-4">
          <h2 className="text-sm font-bold">Resumo do pedido</h2>
          {items.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Seu carrinho está vazio.{" "}
              <Link to="/" className="font-semibold text-brand">
                Voltar à loja
              </Link>
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {items.map((item) => (
                <li key={item.id} className="flex gap-3">
                  <img src={item.image} alt={item.title} className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs">{item.title}</p>
                    <p className="mt-1 text-sm font-bold">
                      {currency(item.price)}{" "}
                      <span className="text-xs font-normal text-muted-foreground">x{item.quantity}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Frete */}
        <section className="border-b border-border px-4 py-4">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Truck className="h-4 w-4" /> Opções de envio
          </h2>
          <div className="mt-3 space-y-2">
            {[
              { id: "free" as const, label: "Frete grátis", detail: `Receba até ${product.deliveryDate}`, price: "Grátis" },
              { id: "express" as const, label: "Envio expresso", detail: "Receba em até 3 dias úteis", price: currency(product.shippingFee) },
            ].map((opt) => (
              <button
                key={opt.id}
                className={`flex w-full items-center justify-between rounded-lg border p-3 text-left ${shipping === opt.id ? "border-brand bg-brand-soft" : "border-border"}`}
                onClick={() => setShipping(opt.id)}
              >
                <span>
                  <span className="block text-sm font-semibold">{opt.label}</span>
                  <span className="block text-xs text-muted-foreground">{opt.detail}</span>
                </span>
                <span className="text-sm font-semibold">{opt.price}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Cupom */}
        <section className="border-b border-border px-4 py-4">
          <button className="flex w-full items-center gap-2 text-sm font-bold">
            <Ticket className="h-4 w-4" /> Cupons
            <span className="ml-auto text-xs font-normal text-muted-foreground">
              {product.couponText}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        </section>

        {/* Pagamento */}
        <section className="border-b border-border px-4 py-4">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <CreditCard className="h-4 w-4" /> Forma de pagamento
          </h2>
          <div className="mt-3 space-y-2">
            <button
              className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left ${payment === "pix" ? "border-brand bg-brand-soft" : "border-border"}`}
              onClick={() => setPayment("pix")}
            >
              <QrCode className="h-5 w-5 shrink-0" />
              <span className="flex-1">
                <span className="block text-sm font-semibold">Pix</span>
                <span className="block text-xs text-success">8% de desconto à vista</span>
              </span>
              {payment === "pix" && <span className="h-3 w-3 rounded-full bg-brand" />}
            </button>
            <button
              className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left ${payment === "card" ? "border-brand bg-brand-soft" : "border-border"}`}
              onClick={() => setPayment("card")}
            >
              <CreditCard className="h-5 w-5 shrink-0" />
              <span className="flex-1">
                <span className="block text-sm font-semibold">Cartão de crédito</span>
                <span className="block text-xs text-muted-foreground">Em até 12x sem juros</span>
              </span>
              {payment === "card" && <span className="h-3 w-3 rounded-full bg-brand" />}
            </button>
            <button
              className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left ${payment === "boleto" ? "border-brand bg-brand-soft" : "border-border"}`}
              onClick={() => setPayment("boleto")}
            >
              <Ticket className="h-5 w-5 shrink-0" />
              <span className="flex-1">
                <span className="block text-sm font-semibold">Boleto bancário</span>
                <span className="block text-xs text-muted-foreground">Aprovação em 1-2 dias úteis</span>
              </span>
              {payment === "boleto" && <span className="h-3 w-3 rounded-full bg-brand" />}
            </button>
          </div>
          {payment === "card" && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <input placeholder="Número do cartão" className="col-span-2 rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-ring" />
              <input placeholder="Validade (MM/AA)" className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-ring" />
              <input placeholder="CVV" className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-ring" />
              <input placeholder="Nome impresso no cartão" className="col-span-2 rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-ring" />
            </div>
          )}
        </section>

        {/* Totais */}
        <section className="px-4 py-4 text-sm">
          <div className="flex justify-between py-1">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{currency(subtotal)}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-muted-foreground">Frete</span>
            <span>{shippingCost === 0 ? "Grátis" : currency(shippingCost)}</span>
          </div>
          {pixDiscount > 0 && (
            <div className="flex justify-between py-1 text-success">
              <span>Desconto Pix (8%)</span>
              <span>-{currency(pixDiscount)}</span>
            </div>
          )}
          <div className="mt-2 flex justify-between border-t border-border pt-3 text-base font-bold">
            <span>Total</span>
            <span className="text-brand">{currency(total)}</span>
          </div>
          <p className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
            <Shield className="h-3.5 w-3.5" /> Pagamento 100% seguro · Devoluções gratuitas em 30 dias
          </p>
        </section>

        {/* Bottom CTA */}
        <footer className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-border bg-background px-4 py-3">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Total</span>
            <span className="text-lg font-bold text-brand">{currency(total)}</span>
          </div>
          <button
            className="w-full rounded-full bg-brand py-3.5 text-sm font-bold text-brand-foreground disabled:opacity-50"
            disabled={items.length === 0}
            onClick={() => {
              clear();
              setPlaced(true);
              window.scrollTo(0, 0);
            }}
          >
            Fazer pedido
          </button>
        </footer>
      </div>
    </div>
  );
}
