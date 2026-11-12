import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { ArrowRight, LoaderCircle, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StoreLogo } from "@/components/store/StoreLogo";
import { recoveryEmailSchema } from "@/lib/tracking-recovery";
import { paidOrderTrackingHash, type LastOrder } from "@/lib/last-order";
import { lookupTrackingOrders } from "@/lib/tracking-recovery.functions";

export const Route = createFileRoute("/acompanhar-pedido")({
  head: () => ({ meta: [
    { title: "Acompanhar pedido — Consulta por e-mail" },
    { name: "description", content: "Consulte seus pedidos pagos usando o e-mail informado na compra." },
    { property: "og:title", content: "Acompanhar pedido — Consulta por e-mail" },
    { property: "og:description", content: "Consulte o acompanhamento das suas compras com segurança." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: TrackingRecoveryPage,
});

type RecoveredOrder = LastOrder & { createdAt: string };

function TrackingRecoveryPage() {
  const lookup = useServerFn(lookupTrackingOrders);
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [orders, setOrders] = useState<RecoveredOrder[]>([]);
  const [error, setError] = useState("");

  function openOrder(order: RecoveredOrder) {
    const hash = paidOrderTrackingHash(order);
    if (!hash) { setError("Não foi possível acessar essa compra. Tente novamente."); return; }
    window.location.assign(`/rastreio#${hash}`);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(""); setOrders([]);
    const parsed = recoveryEmailSchema.safeParse({ email });
    if (!parsed.success) { setError("Digite um e-mail válido."); return; }
    setPending(true);
    try {
      const result = await lookup({ data: { email: parsed.data.email } });
      if (result.status === "rate_limited") { setError("Muitas tentativas. Aguarde alguns minutos e tente novamente."); return; }
      if (result.status === "not_found") { setError("Não encontramos uma compra aprovada com esse e-mail. Confira se você digitou o mesmo e-mail usado no checkout."); return; }
      if (result.orders.length === 1 && result.orders[0]) openOrder(result.orders[0]);
      else setOrders(result.orders);
    } catch { setError("Não foi possível consultar o pedido. Tente novamente."); }
    finally { setPending(false); }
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
      {orders.length > 1 && <div className="mt-6 space-y-3"><h2 className="font-semibold">Escolha seu pedido</h2>{orders.map(order => {
        const products = order.items?.map(item => `${item.title} x${item.quantity}`).join(", ") || "Compra confirmada";
        const date = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(order.createdAt));
        return <Button key={order.id} variant="outline" disabled={pending} onClick={() => openOrder(order)} className="h-auto w-full justify-between gap-3 py-3">
          <span className="min-w-0 text-left"><span className="block">Pedido {order.id.slice(0, 8).toUpperCase()}</span><span className="block text-xs font-normal text-muted-foreground">{date} · {products}</span></span><ArrowRight className="size-4 shrink-0" />
        </Button>;
      })}</div>}
      <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 shrink-0" />Consulta segura dos pedidos pagos registrados com este e-mail.</p>
    </section>
  </main>;
}
