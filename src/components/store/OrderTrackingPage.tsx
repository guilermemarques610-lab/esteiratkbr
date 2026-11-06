import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, CheckCircle2, Copy, MapPin, Package, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCustomerTracking } from "@/lib/order-tracking.functions";
import { shipmentLabels } from "@/lib/order-tracking";
import { copyTextToClipboard } from "@/lib/clipboard";

export function OrderTrackingPage({ confirmation = false }: { confirmation?: boolean }) {
  const read = useServerFn(getCustomerTracking);
  const [result, setResult] = useState<Awaited<ReturnType<typeof getCustomerTracking>> | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    let active = true;
    const load = async () => {
      const access = new URLSearchParams(window.location.hash.slice(1));
      try {
        const data = await read({ data: { orderId: access.get("pedido") ?? "", token: access.get("acesso") ?? "" } });
        if (active) { setResult(data); setError(""); }
      } catch { if (active) setError("Este link não está disponível. Use o link privado recebido com seu pedido."); }
    };
    void load();
    const timer = setInterval(() => void load(), 30_000);
    return () => { active = false; clearInterval(timer); };
  }, [read]);
  const order = result?.order;
  const date = (value: string) => new Date(value).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  const goTracking = () => window.location.replace(`/rastreio${window.location.hash}`);
  const events = order ? [...(result?.events ?? []),
    { id: "paid", status: "pago", description: "Pagamento aprovado pela plataforma.", occurred_at: order.paidAt ?? order.createdAt, city: null, region: null, proof_url: null },
    { id: "created", status: "realizado", description: "Pedido registrado na Lar Achadinhos.", occurred_at: order.createdAt, city: null, region: null, proof_url: null }]
    .sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at)) : [];
  return <main className="min-h-screen bg-background text-foreground">
    <header className="border-b border-border"><div className="mx-auto flex h-16 max-w-2xl items-center gap-3 px-5">
      <Button asChild variant="ghost" size="icon"><Link to="/" aria-label="Voltar à loja"><ArrowLeft /></Link></Button>
      <h1 className="text-lg font-bold">{confirmation ? "Confirmação do pedido" : "Rastrear pedido"}</h1>
    </div></header>
    <div className="mx-auto max-w-2xl px-5 py-8">
      {error ? <div role="alert" className="py-12 text-center"><Package className="mx-auto mb-4 size-10 text-muted-foreground" /><p>{error}</p></div>
        : !result ? <p role="status" className="py-12 text-center text-muted-foreground">Consultando seu pedido…</p>
        : !order ? <div className="py-12 text-center"><Package className="mx-auto mb-4 size-10 text-muted-foreground" /><h2 className="text-xl font-bold">Aguardando confirmação do pagamento</h2><p className="mt-3 text-muted-foreground">A confirmação aparecerá somente após a aprovação pela plataforma.</p></div>
        : confirmation ? <section className="py-10 text-center"><CheckCircle2 className="mx-auto size-16 text-pix-text" /><h2 className="mt-6 text-2xl font-bold">Compra confirmada!</h2>
          <p className="mt-3 text-muted-foreground">Recebemos o pagamento do seu pedido.</p><p className="mt-2 font-semibold">Pedido {order.id.slice(0, 8).toUpperCase()}</p>
          <Button onClick={goTracking} className="mt-8 min-h-14 w-full max-w-md whitespace-normal">ACOMPANHAR MEU PEDIDO <ArrowRight /></Button>
        </section> : <>
          <div className="flex items-start justify-between gap-4"><div><p className="text-sm text-muted-foreground">Pedido</p><p className="mt-1 font-bold">{order.id.slice(0, 8).toUpperCase()}</p></div>
            <span className="flex items-center gap-2 text-sm font-semibold text-pix-text"><CheckCircle2 className="size-4" />{shipmentLabels[events[0]?.status ?? "pago"]}</span></div>
          <section className="mt-7 border-y border-border py-5"><div className="flex gap-3"><Truck className="mt-1 size-5 text-muted-foreground" /><div className="min-w-0 flex-1">
            <h2 className="font-semibold">{order.carrier || "Informações de envio"}</h2>
            {order.code ? <div className="mt-2 flex items-center gap-2"><span className="break-all text-sm">{order.code}</span><Button variant="ghost" size="icon" aria-label="Copiar código de rastreamento" onClick={async () => setCopied(await copyTextToClipboard(order.code ?? ""))}><Copy /></Button>{copied && <span role="status" className="text-xs text-pix-text">Copiado</span>}</div>
              : <p className="mt-2 text-sm text-muted-foreground">O rastreamento está sendo preparado.</p>}
            {order.estimatedAt && <p className="mt-2 text-sm">Previsão de entrega: {new Date(`${order.estimatedAt}T12:00:00`).toLocaleDateString("pt-BR")}</p>}
            {order.url && <Button asChild variant="link" className="mt-2 h-auto px-0"><a href={order.url} rel="noopener noreferrer" target="_blank">Consultar transportadora <ArrowRight /></a></Button>}
          </div></div></section>
          <section className="py-7"><h2 className="mb-6 font-bold">Movimentações do pedido</h2><ol>
            {events.map((event, index) => <li key={event.id} className="grid grid-cols-[72px_20px_1fr] gap-3">
              <time className="pb-7 text-xs leading-5 text-muted-foreground" dateTime={event.occurred_at}>{date(event.occurred_at)}</time>
              <div className="flex flex-col items-center"><span className={`mt-1 size-3 shrink-0 rounded-full ${index === 0 ? "bg-pix" : "bg-border"}`} />{index < events.length - 1 && <span className="w-px flex-1 bg-border" />}</div>
              <div className="min-w-0 pb-7"><h3 className={`text-sm font-semibold ${index === 0 ? "text-pix-text" : "text-foreground"}`}>{shipmentLabels[event.status] ?? event.status}</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">{event.description}</p>
                {(event.city || event.region) && <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" />{[event.city, event.region].filter(Boolean).join(" · ")}</p>}
                {event.proof_url && <a href={event.proof_url} target="_blank" rel="noopener noreferrer"><img src={event.proof_url} alt="Comprovante de entrega fornecido pela transportadora" loading="lazy" referrerPolicy="no-referrer" className="mt-3 max-h-56 max-w-full rounded-md object-contain" /></a>}
              </div></li>)}
          </ol><p className="text-xs text-muted-foreground">Horários de Brasília. Atualizações conforme informações de envio disponíveis.</p></section>
        </>}
    </div>
  </main>;
}