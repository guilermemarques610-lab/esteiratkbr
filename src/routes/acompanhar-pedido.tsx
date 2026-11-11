import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { ArrowRight, LoaderCircle, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StoreLogo } from "@/components/store/StoreLogo";
import { findSavedTrackingOrders } from "@/lib/tracking-recovery";
import { paidOrderTrackingHash, readTrackingRecoveryOrders, type LastOrder } from "@/lib/last-order";
import { requestTrackingRecovery } from "@/lib/tracking-recovery.functions";

export const Route = createFileRoute("/acompanhar-pedido")({
  head: () => ({ meta: [
    { title: "Acompanhar pedido — Consulta por e-mail" },
    { name: "description", content: "Consulte sua compra salva neste navegador usando o e-mail do pedido." },
    { property: "og:title", content: "Acompanhar pedido — Consulta por e-mail" },
    { property: "og:description", content: "Consulte o acompanhamento das suas compras com segurança." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: TrackingRecoveryPage,
});
function TrackingRecoveryPage() {
  const request = useServerFn(requestTrackingRecovery);
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [orders, setOrders] = useState<LastOrder[]>([]);
  const [error, setError] = useState("");
  async function openOrder(order: LastOrder) {
    if (pending) return;
    const hash = paidOrderTrackingHash(order);
    if (!hash || !order.trackingToken) return;
    setPending(true); setError("");
    try {
      const result = await request({ data: { email, orderId: order.id, token: order.trackingToken } });
      if (!result.allowed) { setError("Não foi possível acessar essa compra. Use o link de acompanhamento recebido no e-mail."); return; }
      window.location.assign(`/rastreio#${hash}`);
    } catch { setError("Não foi possível consultar o pedido. Tente novamente."); }
    finally { setPending(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    const matches = findSavedTrackingOrders(readTrackingRecoveryOrders(), email);
    if (!matches.length) {
      setOrders([]);
      setError("Não encontramos uma compra com esse e-mail salva neste navegador. Abra o link de rastreio do e-mail de confirmação ou volte à aba em que fez a compra.");
      return;
    }
    if (matches.length === 1) { const order = matches[0]; if (order) await openOrder(order); }
    else setOrders(matches);
  }
  return <main className="min-h-screen bg-background text-foreground">
    <header className="border-b border-border px-6 py-4"><div className="mx-auto flex max-w-5xl items-center gap-3"><StoreLogo className="h-11 w-11" /><span className="font-display text-lg font-bold">Acompanhar pedido</span></div></header>
    <section className="mx-auto max-w-md px-6 py-16 sm:py-24">
      <div className="mb-6 flex size-14 items-center justify-center rounded-lg bg-brand-soft text-brand"><Mail className="size-7" /></div>
      <h1 className="font-display text-3xl font-bold">Onde está meu pedido?</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">Informe o e-mail usado na compra para acompanhar seu pedido.</p>
      <form onSubmit={submit} className="mt-8 space-y-5">
          <div className="space-y-2"><label htmlFor="tracking-email" className="text-sm font-semibold">E-mail da compra</label><Input id="tracking-email" type="email" autoComplete="email" required maxLength={254} placeholder="seuemail@exemplo.com" value={email} onChange={event => setEmail(event.target.value)} className="h-12" disabled={pending} /></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={pending} className="h-12 w-full gap-2">{pending ? <LoaderCircle className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}{pending ? "Consultando…" : "Acompanhar meu pedido"}</Button>
        </form>
      {orders.length > 1 && <div className="mt-6 space-y-3"><h2 className="font-semibold">Escolha seu pedido</h2>{orders.map(order => <Button key={order.id} variant="outline" disabled={pending} onClick={() => void openOrder(order)} className="h-auto w-full justify-between py-3">Pedido {order.id.slice(0, 8).toUpperCase()}<ArrowRight className="size-4" /></Button>)}</div>}
      <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 shrink-0" />Consulta segura da compra salva neste navegador.</p>
    </section>
  </main>;
}