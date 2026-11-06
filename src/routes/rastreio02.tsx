import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getCustomerTracking } from "@/lib/order-tracking.functions";
import { Search, ArrowLeft, CircleCheck, CircleHelp, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trackingSimulation, simulationDate } from "@/lib/tracking-simulation";
import { lookupTrackingCode } from "@/lib/tracking-lookup.functions";

export const Route = createFileRoute("/rastreio02")({
  head: () => ({ meta: [
    { title: "Consulta de objetos — Lar Achadinhos" },
    { name: "description", content: "Consulte o andamento do seu pedido Lar Achadinhos pelo código de rastreio." },
    { property: "og:title", content: "Consulta de objetos — Lar Achadinhos" },
    { property: "og:description", content: "Rastreie seu pedido pelo código de envio." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" },
  ] }),
  component: Rastreio02,
});

type Ev = { status: string; description: string; occurred_at: string; city: string | null; region: string | null };
type Result = { found: false } | { found: true; code: string; events: Ev[] } | null;


function Rastreio02() {
  const [expanded, setExpanded] = useState(true);
  const [simulation, setSimulation] = useState<{ purchasedAt: string; city: string | null } | null>(null);
  const [now, setNow] = useState(0);
  const [help, setHelp] = useState(false);
  const [preview, setPreview] = useState(false);
  const [productImages, setProductImages] = useState<Record<string, string>>({});
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const [order, setOrder] = useState<{ code: string | null; amount: number; items: { title: string; quantity: number; price: number }[] } | null>(null);

  useEffect(() => {
    if (!order) return;
    let cancelled = false;
    import("@/data/reference-products").then(({ referenceProducts }) => {
      const images: Record<string, string> = {};
      for (const item of order.items) {
        const product = referenceProducts.find(p => p.title === item.title || (preview && item.title.startsWith("Esteira") && p.id === "ref-20455"));
        if (product?.images[0]) images[item.title] = product.images[0];
      }
      if (!cancelled) setProductImages(images);
    });
    return () => { cancelled = true; };
  }, [order, preview]);

  useEffect(() => {
    const h = new URLSearchParams(window.location.hash.slice(1));
    const orderId = h.get("pedido"), token = h.get("acesso");
    if (!orderId || !token) {
      // Sem link de pedido: mostra o card preenchido apenas para visualização do layout.
      setPreview(true);
      setSimulation({ purchasedAt: "2026-11-03T06:20:00Z", city: "São Paulo" });
      setOrder({ code: "LA123456789BR", amount: 79.9, items: [{ title: "Esteira Elétrica Ergométrica Dobrável — 220V", quantity: 1, price: 79.9 }] });
      return;
    }
    let stop = false, timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      try {
        const r = await getCustomerTracking({ data: { orderId, token } });
        if (stop) return;
        if (r.verified && r.order) {
          setSimulation({ purchasedAt: r.order.createdAt, city: r.order.city ?? null });
          setOrder({ code: r.order.code, amount: r.order.amount, items: r.order.items });
          if (r.order.code) {
            setValue(r.order.code);
            setResult({ found: true, code: r.order.code, events: r.events as Ev[] });
          }
          if (!r.order.code) timer = setTimeout(load, 4000);
        } else timer = setTimeout(load, 4000);
      } catch { /* link inválido: mantém a busca manual */ }
    };
    load();
    return () => { stop = true; clearTimeout(timer); };
  }, []);

  async function search() {
    const code = value.split(/[;,\s]+/).find(Boolean) ?? "";
    if (!code) return setResult({ found: false });
    setLoading(true);
    setPreview(false);
    setSimulation(null);
    try { setResult(await lookupTrackingCode({ data: { code } })); }
    catch { setResult({ found: false }); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  const events: (Ev & { reached?: boolean; segmentProgress?: number })[] = simulation ? trackingSimulation(simulation.purchasedAt, simulation.city, now) : result?.found ? result.events : [];
  const nextStage = events.find(e => e.reached === false);
  const remaining = nextStage ? Math.max(0, Date.parse(nextStage.occurred_at) - now) : 0;
  const countdown = `${String(Math.floor(remaining / 3600000)).padStart(2, "0")}:${String(Math.floor(remaining / 60000) % 60).padStart(2, "0")}:${String(Math.floor(remaining / 1000) % 60).padStart(2, "0")}`;
  const showFound = !result || result.found;
  const visibleEvents = expanded ? events : events.slice(0, 2);

  return (
    <div className="tracking-reference min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-3 py-3 sm:px-6">
          <Button variant="ghost" size="icon" aria-label="Voltar" onClick={() => window.history.back()}><ArrowLeft /></Button>
          <h1 className="text-xl font-semibold">Rastrear pacote</h1>
          <Button variant="ghost" size="icon" aria-label="Ajuda sobre rastreamento" onClick={() => setHelp(!help)} aria-expanded={help}><CircleHelp /></Button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl">
        {help && <p className="border-b border-border px-6 py-4 text-sm text-muted-foreground">As movimentações são atualizadas quando há informações reais do envio. Para consultar seu pedido, use o link recebido após o pagamento.</p>}
        {simulation && <div className="border-b border-border px-3 py-3 sm:px-6">
          <p className="text-sm font-semibold text-primary">Simulação de acompanhamento — não é rastreamento real</p>
          <p className="mt-1 text-xs text-muted-foreground">{preview ? "Pedido de demonstração. " : ""}Etapas ilustrativas; não confirmam postagem, localização ou entrega do pacote.</p>
          {nextStage && <p className="mt-2 text-xs text-muted-foreground">Próxima etapa simulada em <strong className="font-mono text-primary">{countdown}</strong></p>}
        </div>}
        <details className="border-b border-border px-3 py-3 text-sm sm:px-6">
          <summary className="cursor-pointer text-muted-foreground">Consultar código de rastreio</summary>
          <div className="min-w-0 flex-1">
            <label htmlFor="obj" className="text-xs text-muted-foreground">Código de rastreio</label>
            <div className="mt-1 flex gap-2">
              <input id="obj" value={value} onChange={e => setValue(e.target.value)} onKeyDown={e => { if (e.key === "Enter") search(); }} placeholder={order?.code ?? "Digite o código"} className="h-10 min-w-0 flex-1 rounded border border-input bg-background px-3 text-sm" />
              <Button onClick={search} disabled={loading} variant="outline" size="icon" className="h-10 w-10" aria-label="Pesquisar"><Search /></Button>
            </div>
          </div>
        </details>
        <section className="px-3 pb-4 pt-5 sm:px-6" aria-label="Movimentações do pacote">
          {showFound ? (
            <ol>
              {visibleEvents.length > 0 ? visibleEvents.map((e, i) => (
                <li key={`${e.occurred_at}-${i}`} className="grid grid-cols-[56px_18px_minmax(0,1fr)] gap-x-5 sm:grid-cols-[78px_20px_minmax(0,1fr)] sm:gap-x-6">
                  <time className="pt-1 text-xs text-muted-foreground sm:text-base" dateTime={e.occurred_at} title={new Date(e.occurred_at).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}>
                    {simulation && <span className="block">{simulationDate(e.occurred_at)}</span>}
                    {new Date(e.occurred_at).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })}
                  </time>
                  <div className="relative flex justify-center">
                    {i < visibleEvents.length - 1 && <>
                      <span className="absolute -bottom-2.5 top-2.5 w-px bg-border" />
                      {simulation && <span data-simulation-progress={e.segmentProgress} className="simulation-line absolute -bottom-2.5 top-2.5 w-px origin-top bg-primary" style={{ transform: `scaleY(${e.segmentProgress ?? 0})` }} />}
                    </>}
                    {simulation && e.reached ? <CircleCheck data-simulation-check="complete" className="relative mt-0.5 h-5 w-5 fill-success text-primary-foreground" /> : !simulation && e.status === "preparacao" ? <CircleCheck className="relative mt-0.5 h-5 w-5 fill-primary text-primary-foreground" /> : <span className="relative mt-2 h-2 w-2 rounded-full bg-border" />}
                  </div>
                  <div className={`min-w-0 pb-6 sm:pb-8 ${simulation && !e.reached ? "opacity-50" : ""}`}>
                    {!simulation && e.status === "preparacao" && <p className="mb-1 text-base font-semibold sm:text-xl">Pedido realizado</p>}
                    <p className="text-base leading-snug text-muted-foreground sm:text-xl">{e.description}</p>
                    {e.city && <p className="mt-2 text-base italic text-muted-foreground sm:text-xl">{e.city}{e.region ? ` / ${e.region}` : ""}</p>}
                  </div>
                </li>
              )) : (
                <li className="grid grid-cols-[64px_24px_minmax(0,1fr)] gap-x-3 sm:grid-cols-[90px_28px_minmax(0,1fr)] sm:gap-x-5">
                  <span className="pt-1 text-sm text-muted-foreground">—</span>
                  <CircleCheck className="mt-1 h-6 w-6 fill-muted text-muted-foreground" />
                  <div className="pb-6">
                    <p className="text-base font-semibold leading-relaxed sm:text-lg">Produto encontrado e preparando para o envio</p>
                    <p className="mt-3 text-base leading-relaxed text-muted-foreground">Rastreamento sendo preparado. As movimentações aparecem assim que houver uma atualização do envio.</p>
                  </div>
                </li>
              )}
            </ol>
          ) : <p className="py-8 text-center text-muted-foreground">Etiqueta não encontrada</p>}
          {events.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Horários mostrados no fuso de São Paulo</p>}
          {events.length > 2 && <Button variant="ghost" className="ml-[94px] mt-3 flex px-0 text-base sm:ml-[146px]" onClick={() => setExpanded(!expanded)}>{expanded ? "Exibir menos" : "Exibir mais"}{expanded ? <ChevronUp /> : <ChevronDown />}</Button>}
        </section>
        {order && (
          <section className="border-y-8 border-muted px-4 py-5 sm:px-6" aria-label="Seu pedido">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">{order.items.reduce((total, item) => total + item.quantity, 0)} {order.items.reduce((total, item) => total + item.quantity, 0) === 1 ? "item" : "itens"}</h2>
              <span className="text-xs text-muted-foreground">Seu pedido</span>
            </div>
            <p className="mt-3 break-words text-sm text-muted-foreground">Código de rastreio: <strong className="text-foreground">{order.code ?? "gerando..."}</strong></p>
            <ul className="mt-5 divide-y divide-border">
              {order.items.map((it, i) => (
                <li key={i} className="flex items-start justify-between gap-4 py-4 text-sm">
                  {productImages[it.title] && <img src={productImages[it.title]} alt={it.title} className="h-14 w-14 shrink-0 object-contain sm:h-20 sm:w-20" />}
                  <span className="min-w-0 leading-relaxed">{it.quantity}x {it.title}</span>
                  <span className="shrink-0 pt-1">{(it.price * it.quantity).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-border pt-5 text-right text-sm font-semibold">Total pago: {order.amount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</p>
          </section>
        )}
      </main>
    </div>
  );
}
