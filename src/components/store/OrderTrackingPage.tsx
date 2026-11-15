import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Check, CheckCircle2, ChevronLeft, ChevronDown, ChevronUp, CircleHelp, Copy, LocateFixed, MapPin, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCustomerTracking } from "@/lib/order-tracking.functions";
import { shipmentLabels } from "@/lib/order-tracking";
import { trackingSimulation } from "@/lib/tracking-simulation";
import { demoMapProgress, demoStart, demoDestination, type DemoStop } from "@/lib/tracking-demo-map";
const TrackingDemoMap = lazy(() => import("./TrackingDemoMap"));
import { copyTextToClipboard } from "@/lib/clipboard";
import { DeliveryAssistant } from "./DeliveryAssistant";

type TrackEvent = { id: string; status: string; description: string; occurred_at: string; city: string | null; region: string | null; proof_url: string | null };
type TrackItem = { id: string; title: string; quantity: number; price: number; image: string | null };
type TrackOrder = { id: string; createdAt: string; paidAt: string | null; city: string | null; region: string | null; destination: DemoStop | null; code: string | null; carrier: string | null; estimatedAt: string | null; url: string | null; items?: TrackItem[]; amount?: number | null };

/** Produto mostrado na prévia da demonstração; o pedido real traz o item comprado. */
const DEMO_PRODUCT_ID = "ref-20455";
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const MAJOR = new Set(["realizado", "pago", "enviado", "transito", "saiu_entrega", "entregue"]);

function exampleData(): { order: TrackOrder; events: TrackEvent[] } {
  const h = (hours: number) => new Date(Date.parse(demoStart) + (70 - hours) * 3_600_000).toISOString();
  const ev = (id: string, status: string, description: string, hours: number, city: string | null): TrackEvent => ({ id, status, description, occurred_at: h(hours), city, region: null, proof_url: null });
  return {
    order: { id: "exemplo-0000", createdAt: demoStart, paidAt: h(69), city: demoDestination.city, region: demoDestination.region, destination: demoDestination, code: "LA739104826BR", carrier: "Transportadora · Envio padrão", estimatedAt: null, url: null, items: [], amount: 0 },
    events: [
      ev("e1", "saiu_entrega", "Saiu para entrega", 2, demoDestination.city),
      ev("e2", "transito", `Chegou à instalação de destino em ${demoDestination.city}.`, 9, demoDestination.city),
      ev("e3", "distribuicao", "Partiu das instalações do parceiro de transporte em Guarulhos.", 20, "Guarulhos"),
      ev("e4", "recebido_transportadora", "Chegou às instalações da transportadora em Barueri.", 40, "Barueri"),
      ev("e5", "enviado", "Pacote retirado e atualmente está em Vinhedo.", 60, "Vinhedo"),
      ev("e6", "preparacao", "Pedido embalado e pronto para retirada.", 66, null),
    ],
  };
}

export function OrderTrackingPage({ confirmation = false }: { confirmation?: boolean }) {
  const [now, setNow] = useState(0);
  useEffect(() => { const tick = () => setNow(Date.now()); tick(); const timer = setInterval(tick, 1000); return () => clearInterval(timer); }, []);
  const read = useServerFn(getCustomerTracking);
  const [result, setResult] = useState<{ order: TrackOrder | null; events: TrackEvent[] } | null>(null);
  const [error, setError] = useState("");
  const [example, setExample] = useState(false);
  const [demoItems, setDemoItems] = useState<TrackItem[]>([]);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const access = new URLSearchParams(window.location.hash.slice(1));
    if (!confirmation && !access.get("pedido")) {
      setExample(true); setResult(exampleData());
      // O catálogo entra só na prévia, sem pesar na abertura do rastreio real.
      void import("@/data/products").then(({ products }) => {
        const offer = products.find(p => p.id === DEMO_PRODUCT_ID) ?? products[0];
        if (offer) setDemoItems([{ id: offer.id, title: offer.title, quantity: 1, price: offer.price, image: offer.images[0] ?? null }]);
      }).catch(() => { /* a prévia continua útil sem a foto */ });
      return;
    }
    let active = true;
    const load = async () => {
      try {
        const data = await read({ data: { orderId: access.get("pedido") ?? "", token: access.get("acesso") ?? "" } });
        if (active) { setResult(data as never); setError(""); }
      } catch { if (active) setError("Este link não está disponível. Use o link privado recebido com seu pedido."); }
    };
    void load();
    const timer = setInterval(() => void load(), 30_000);
    return () => { active = false; clearInterval(timer); };
  }, [read, confirmation]);

  const order = result?.order;
  const orderItems = example ? demoItems : (order?.items ?? []);
  const orderTotal = example ? orderItems.reduce((s, i) => s + i.price * i.quantity, 0) : (order?.amount ?? 0);
  const itemCount = orderItems.reduce((s, i) => s + i.quantity, 0);
  const trackingNow = example ? Date.parse(demoStart) : now;
  const day = (v: string) => new Date(v).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "short" });
  const time = (v: string) => new Date(v).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
  // This map's seven-day schedule ends at 168h.
  const simulated = order && trackingNow ? trackingSimulation(order.createdAt, null, trackingNow).map((e, i) => {
    const occurred_at = i >= 6 ? new Date(Date.parse(order.createdAt) + (i + 1) * 86400000).toISOString() : e.occurred_at;
    return { ...e, occurred_at, reached: trackingNow >= Date.parse(occurred_at), id: `demo-${i}`, status: i === 0 ? "realizado" : "simulation",
      simulationDay: i + 1,
      city: order.destination ? demoMapProgress(order.createdAt, Date.parse(occurred_at), order.destination).city : order.city, proof_url: null };
  }) : [];
  const visible = simulated;
  const accessToken = typeof window === "undefined" ? "" : new URLSearchParams(window.location.hash.slice(1)).get("acesso") ?? "";

  const header = (overlay: boolean) => <header className={overlay ? "absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4" : "sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border bg-background px-3"}>
    <Button asChild variant="ghost" size="icon" className={overlay ? "rounded-full bg-background shadow" : ""}><Link to="/loja" aria-label="Voltar à loja"><ChevronLeft className="size-6" /></Link></Button>
    {!overlay && <h1 className="text-base font-bold">{confirmation ? "Confirmação do pedido" : "Rastrear pacote"}</h1>}
    {overlay && <h1 className="sr-only">Rastrear pacote</h1>}
    <span className={`grid size-10 place-items-center ${overlay ? "rounded-full bg-background shadow" : ""}`}><CircleHelp className="size-6" /></span>
  </header>;

  if (confirmation || error || !result || !order) return <main className="min-h-screen bg-background text-foreground">
    {header(false)}
    <div className="mx-auto max-w-xl px-5 py-10 text-center">
      {error ? <p role="alert">{error}</p>
        : !result ? <p role="status" className="text-muted-foreground">Consultando seu pedido…</p>
        : !order ? <><h2 className="text-xl font-bold">Aguardando confirmação do pagamento</h2><p className="mt-3 text-muted-foreground">O rastreio aparece assim que o pagamento for aprovado.</p></>
        : <><CheckCircle2 className="mx-auto size-16 text-pix-text" /><h2 className="mt-6 text-2xl font-bold">Compra confirmada!</h2>
          <p className="mt-2 font-semibold">Pedido {order.id.slice(0, 8).toUpperCase()}</p>
          <Button onClick={() => window.location.replace(`/rastreio${window.location.hash}`)} className="mt-8 min-h-14 w-full">ACOMPANHAR MEU PEDIDO <ArrowRight /></Button></>}
    </div>
  </main>;

  return <main className="min-h-screen bg-background text-foreground">
    <div className="relative mx-auto max-w-xl">
      {header(true)}
      <Suspense fallback={<div className="h-64 bg-muted" />}><TrackingDemoMap createdAt={order.createdAt} now={trackingNow} destination={order.destination} /></Suspense>
      <section className="px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-2 font-semibold"><span className="rounded bg-destructive px-1 text-[10px] font-black text-destructive-foreground">ENVIO</span><span className="truncate">{order.carrier || "Envio padrão"}</span></p>
          {order.url ? <a href={order.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-sm font-medium text-primary">Contato</a> : <span className="shrink-0 text-sm text-muted-foreground">Contato</span>}
        </div>
        {order.code ? <button type="button" className="mt-2 flex items-center gap-1.5 text-sm" aria-label="Copiar código de rastreamento" onClick={async () => setCopied(await copyTextToClipboard(order.code ?? ""))}>
          <span className="break-all">{order.code}</span><Copy className="size-4" />{copied && <span role="status" className="text-xs text-pix-text">Copiado</span>}
        </button> : <p className="mt-2 text-sm text-muted-foreground">Código de rastreio em preparação.</p>}
        {order.estimatedAt && <p className="mt-1 text-sm text-muted-foreground">Previsão: {new Date(`${order.estimatedAt}T12:00:00`).toLocaleDateString("pt-BR")}</p>}
      </section>
      <div className="h-2 bg-muted" />
      <section className="px-4 pt-5 pb-8">
        <ol className="tracking-animated-timeline">
          {visible.map((e, i) => {
            const showDay = i === 0 || day(e.occurred_at) !== day(visible[i - 1]?.occurred_at ?? e.occurred_at);
            const active = e.reached && visible[i + 1]?.reached === false;
            return <li key={e.id} className="grid grid-cols-[60px_22px_1fr] gap-2">
              <time dateTime={e.occurred_at} className="text-xs leading-5 text-muted-foreground">{showDay && <span className="block">{day(e.occurred_at)}</span>}{time(e.occurred_at)}</time>
              <div className="flex flex-col items-center">
                {e.reached ? <span className={`mt-0.5 grid size-4 place-items-center rounded-full bg-pix ${active ? "timeline-active-check" : ""}`}><Check className="size-3 text-background" strokeWidth={3} /></span> : <span className="mt-1.5 size-2 rounded-full bg-border" />}
                {i < visible.length - 1 && <span className={`w-px flex-1 bg-border ${active ? "timeline-next-stage" : ""}`} aria-hidden="true" />}
              </div>
              <div className="min-w-0 pb-6">
                <p className={`text-[15px] leading-6 ${e.reached ? "font-semibold text-foreground" : "text-muted-foreground"}`}>Dia {e.simulationDay}: {e.description}.</p>
                {e.city && <p className="mt-1 text-sm font-semibold italic text-muted-foreground">{e.city}</p>}
                {e.proof_url && <figure className="mt-2"><a href={e.proof_url} target="_blank" rel="noopener noreferrer"><img src={e.proof_url} alt="Imagem da transportadora" loading="lazy" referrerPolicy="no-referrer" className="max-h-48 rounded-md object-cover" /></a><figcaption className="mt-1 text-xs text-muted-foreground">Imagens da transportadora</figcaption></figure>}
              </div>
            </li>;
          })}
        </ol>
        <p className="text-xs text-muted-foreground">Horários mostrados no fuso horário de Brasília</p>
      </section>
      {orderItems.length > 0 && <section className="border-t border-border bg-background px-4 py-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-bold">{itemCount} {itemCount === 1 ? "item" : "itens"}</p>
          <p className="text-sm text-muted-foreground">Seu pedido</p>
        </div>
        {order.code && <p className="mt-1 text-sm text-muted-foreground">Código de rastreio: <span className="font-bold break-all text-foreground">{order.code}</span></p>}
        <ul>
          {orderItems.map((item, i) => <li key={`${item.id || item.title}-${i}`} className="mt-3 flex items-center gap-3">
            {item.image
              ? <img src={item.image} alt={item.title} loading="lazy" referrerPolicy="no-referrer" className="size-16 shrink-0 rounded-md border border-border bg-muted object-cover" />
              : <span className="grid size-16 shrink-0 place-items-center rounded-md border border-border bg-muted text-brand"><ShieldCheck className="size-8" aria-label="Garantia estendida" /></span>}
            <p className="min-w-0 flex-1 text-sm leading-5">{item.quantity}x {item.title}</p>
          </li>)}
        </ul>
        <p className="mt-4 border-t border-border pt-3 text-right text-sm font-bold">Total pago: {brl(orderTotal)}</p>
      </section>}
    </div>
    <DeliveryAssistant orderId={order.id} token={accessToken} context={[
      `Pedido ${order.id.slice(0, 8).toUpperCase()}, comprado em ${day(order.createdAt)}.`,
      `Destino: ${[order.city, order.region].filter(Boolean).join(" - ") || "não informado"}.`,
      `Transportadora: ${order.carrier || "Envio padrão"}. Código: ${order.code || "em preparação"}.`,
      order.estimatedAt ? `Previsão: ${order.estimatedAt}.` : "",
      `Itens: ${orderItems.map(i => `${i.quantity}x ${i.title}`).join(", ") || "não informado"}.`,
      "Etapas (7 dias):", ...visible.map(e => `- ${day(e.occurred_at)} ${time(e.occurred_at)} Dia ${e.simulationDay}: ${e.description}${e.reached ? " (concluída)" : " (prevista)"}`),
    ].filter(Boolean).join("\n").slice(0, 2900)} />
  </main>;
}
