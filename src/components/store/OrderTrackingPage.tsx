import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Check, CheckCircle2, ChevronLeft, ChevronDown, ChevronUp, CircleHelp, Copy, LocateFixed, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCustomerTracking } from "@/lib/order-tracking.functions";
import { shipmentLabels } from "@/lib/order-tracking";
import { copyTextToClipboard } from "@/lib/clipboard";

type TrackEvent = { id: string; status: string; description: string; occurred_at: string; city: string | null; region: string | null; proof_url: string | null };
type TrackOrder = { id: string; createdAt: string; paidAt: string | null; code: string | null; carrier: string | null; estimatedAt: string | null; url: string | null };

const MAJOR = new Set(["realizado", "pago", "enviado", "transito", "saiu_entrega", "entregue"]);

function exampleData(): { order: TrackOrder; events: TrackEvent[] } {
  const h = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
  const ev = (id: string, status: string, description: string, hours: number, city: string | null): TrackEvent => ({ id, status, description, occurred_at: h(hours), city, region: null, proof_url: null });
  return {
    order: { id: "exemplo-0000", createdAt: h(70), paidAt: h(69), code: "BR000000000000", carrier: "Transportadora · Envio padrão", estimatedAt: null, url: null },
    events: [
      ev("e1", "saiu_entrega", "Saiu para entrega", 2, "Taubaté"),
      ev("e2", "transito", "Chegou à instalação de destino em Taubaté.", 9, "Taubaté"),
      ev("e3", "distribuicao", "Partiu das instalações do parceiro de transporte em Guarulhos.", 20, "Guarulhos"),
      ev("e4", "recebido_transportadora", "Chegou às instalações da transportadora em Barueri.", 40, "Barueri"),
      ev("e5", "enviado", "Pacote retirado e atualmente está em Vinhedo.", 60, "Vinhedo"),
      ev("e6", "preparacao", "Pedido embalado e pronto para retirada.", 66, null),
    ],
  };
}

function MapHeader({ city }: { city: string | null }) {
  return <div className="relative h-64 overflow-hidden bg-muted" aria-hidden="true">
    <svg className="absolute inset-0 size-full text-background" preserveAspectRatio="none" viewBox="0 0 400 260">
      <g stroke="currentColor" fill="none">
        <path d="M-10 230 L180 160 L260 140 L420 60" strokeWidth="6" />
        <path d="M40 -10 L120 270" strokeWidth="3" /><path d="M300 -10 L250 270" strokeWidth="3" />
        <path d="M-10 90 L420 120" strokeWidth="2" /><path d="M-10 190 L420 210" strokeWidth="2" />
        <path d="M200 -10 L215 270" strokeWidth="2" />
      </g>
      <path d="M0 225 L170 162 L200 150 L230 70 L255 52" stroke="hsl(0 0% 60%)" strokeWidth="3" fill="none" className="opacity-70" />
    </svg>
    <div className="absolute left-[60%] top-[14%] flex -translate-x-1/2 flex-col items-center">
      {city && <span className="mb-1 rounded bg-background px-2 py-0.5 text-xs font-medium text-pix-text shadow-sm">{city}</span>}
      <MapPin className="size-8 fill-pix text-pix" />
      {city && <span className="mt-1 text-lg font-semibold text-foreground/80">{city}</span>}
    </div>
    <span className="absolute bottom-4 right-4 grid size-11 place-items-center rounded-full bg-background shadow"><LocateFixed className="size-5" /></span>
  </div>;
}

export function OrderTrackingPage({ confirmation = false }: { confirmation?: boolean }) {
  const read = useServerFn(getCustomerTracking);
  const [result, setResult] = useState<{ order: TrackOrder | null; events: TrackEvent[] } | null>(null);
  const [error, setError] = useState("");
  const [example, setExample] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const access = new URLSearchParams(window.location.hash.slice(1));
    if (!confirmation && !access.get("pedido")) { setExample(true); setResult(exampleData()); return; }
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
  const day = (v: string) => new Date(v).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "short" });
  const time = (v: string) => new Date(v).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
  const events: TrackEvent[] = order ? [...(result?.events ?? []),
    ...(example ? [] : [{ id: "paid", status: "pago", description: "Pagamento aprovado pela plataforma.", occurred_at: order.paidAt ?? order.createdAt, city: null, region: null, proof_url: null }]),
    { id: "created", status: "realizado", description: "Pedido realizado.", occurred_at: order.createdAt, city: null, region: null, proof_url: null }]
    .sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at)) : [];
  const visible = expanded || events.length <= 6 ? events : events.slice(0, 5);
  const city = events.find(e => e.city)?.city ?? null;

  const header = (overlay: boolean) => <header className={overlay ? "absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4" : "sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border bg-background px-3"}>
    <Button asChild variant="ghost" size="icon" className={overlay ? "rounded-full bg-background shadow" : ""}><Link to="/" aria-label="Voltar à loja"><ChevronLeft className="size-6" /></Link></Button>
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
      <MapHeader city={city} />
      {example && <p className="bg-muted px-4 py-2 text-center text-xs text-muted-foreground">Exemplo de visualização — o cliente vê aqui as movimentações reais do pedido dele.</p>}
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
        <ol>
          {visible.map((e, i) => {
            const major = MAJOR.has(e.status);
            const showDay = i === 0 || day(e.occurred_at) !== day(visible[i - 1]!.occurred_at);
            return <li key={e.id} className="grid grid-cols-[60px_22px_1fr] gap-2">
              <time dateTime={e.occurred_at} className="text-xs leading-5 text-muted-foreground">{showDay && <span className="block">{day(e.occurred_at)}</span>}{time(e.occurred_at)}</time>
              <div className="flex flex-col items-center">
                {major ? <span className="mt-0.5 grid size-4 place-items-center rounded-full bg-muted-foreground/40"><Check className="size-3 text-background" strokeWidth={3} /></span> : <span className="mt-1.5 size-2 rounded-full bg-border" />}
                {i < visible.length - 1 && <span className="w-px flex-1 bg-border" />}
              </div>
              <div className="min-w-0 pb-6">
                {major && <h3 className="text-[15px] font-semibold">{shipmentLabels[e.status] ?? e.status}</h3>}
                <p className="text-[15px] leading-6 text-muted-foreground">{e.description}</p>
                {e.city && <p className="mt-1 text-sm font-semibold italic text-muted-foreground">{e.city}</p>}
                {e.proof_url && <figure className="mt-2"><a href={e.proof_url} target="_blank" rel="noopener noreferrer"><img src={e.proof_url} alt="Imagem da transportadora" loading="lazy" referrerPolicy="no-referrer" className="max-h-48 rounded-md object-cover" /></a><figcaption className="mt-1 text-xs text-muted-foreground">Imagens da transportadora</figcaption></figure>}
              </div>
            </li>;
          })}
        </ol>
        <p className="text-xs text-muted-foreground">Horários mostrados no fuso horário de Brasília</p>
        {events.length > 6 && <button type="button" onClick={() => setExpanded(v => !v)} className="mx-auto mt-4 flex items-center gap-1 text-sm font-semibold">{expanded ? <>Exibir menos <ChevronUp className="size-4" /></> : <>Exibir mais <ChevronDown className="size-4" /></>}</button>}
      </section>
    </div>
  </main>;
}
