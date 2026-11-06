import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getCustomerTracking } from "@/lib/order-tracking.functions";
import { Search, ArrowLeft, CircleCheck, CircleHelp, ChevronDown, ChevronUp } from "lucide-react";
import { StoreLogo } from "@/components/store/StoreLogo";
import { Button } from "@/components/ui/button";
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
  const [help, setHelp] = useState(false);
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const [order, setOrder] = useState<{ code: string | null; amount: number; items: { title: string; quantity: number; price: number }[] } | null>(null);

  useEffect(() => {
    const h = new URLSearchParams(window.location.hash.slice(1));
    const orderId = h.get("pedido"), token = h.get("acesso");
    if (!orderId || !token) {
      // Sem link de pedido: mostra o card preenchido apenas para visualização do layout.
      setOrder({ code: "LA123456789BR", amount: 79.9, items: [{ title: "Esteira Elétrica Ergométrica Dobrável — 220V", quantity: 1, price: 79.9 }] });
      return;
    }
    let stop = false, timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      try {
        const r = await getCustomerTracking({ data: { orderId, token } });
        if (stop) return;
        if (r.verified && r.order) {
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
    try { setResult(await lookupTrackingCode({ data: { code } })); }
    catch { setResult({ found: false }); }
    finally { setLoading(false); }
  }

  const events = result?.found ? result.events : [];
  const showFound = !result || result.found;
  const visibleEvents = expanded ? events : events.slice(0, 2);

  return (
    <div className="tracking-reference min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-8">
          <Button variant="ghost" size="icon" aria-label="Voltar" onClick={() => window.history.back()}><ArrowLeft /></Button>
          <h1 className="text-xl font-semibold">Rastrear pacote</h1>
          <Button variant="ghost" size="icon" aria-label="Ajuda sobre rastreamento" onClick={() => setHelp(!help)} aria-expanded={help}><CircleHelp /></Button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl">
        {help && <p className="border-b border-border px-6 py-4 text-sm text-muted-foreground">As movimentações são atualizadas quando há informações reais do envio. Para consultar seu pedido, use o link recebido após o pagamento.</p>}
        <div className="flex items-center gap-3 px-6 pt-6 sm:px-8">
          <StoreLogo className="h-10 w-10" />
          <div className="min-w-0 flex-1">
            <label htmlFor="obj" className="text-xs text-muted-foreground">Código de rastreio</label>
            <div className="mt-1 flex gap-2">
              <input id="obj" value={value} onChange={e => setValue(e.target.value)} onKeyDown={e => { if (e.key === "Enter") search(); }} placeholder={order?.code ?? "Digite o código"} className="h-10 min-w-0 flex-1 rounded border border-input bg-background px-3 text-sm" />
              <Button onClick={search} disabled={loading} variant="outline" size="icon" className="h-10 w-10" aria-label="Pesquisar"><Search /></Button>
            </div>
          </div>
        </div>
        <section className="px-6 py-8 sm:px-8" aria-label="Movimentações do pacote">
          {showFound ? (
            <ol>
              {visibleEvents.length > 0 ? visibleEvents.map((e, i) => (
                <li key={`${e.occurred_at}-${i}`} className="grid grid-cols-[64px_24px_minmax(0,1fr)] gap-x-3 sm:grid-cols-[90px_28px_minmax(0,1fr)] sm:gap-x-5">
                  <time className="pt-1 text-xs text-muted-foreground sm:text-sm" dateTime={e.occurred_at}>
                    <span className="block">{new Date(e.occurred_at).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" })}</span>
                    {new Date(e.occurred_at).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })}
                  </time>
                  <div className="relative flex justify-center">
                    {i < visibleEvents.length - 1 && <span className="absolute bottom-0 top-4 w-px bg-border" />}
                    {i === 0 ? <CircleCheck className="relative mt-1 h-6 w-6 fill-muted text-muted-foreground" /> : <span className="relative mt-2 h-2.5 w-2.5 rounded-full bg-border" />}
                  </div>
                  <div className="min-w-0 pb-9">
                    <p className={`text-base leading-relaxed sm:text-lg ${i === 0 ? "font-semibold" : "text-muted-foreground"}`}>{e.description}</p>
                    {e.city && <p className="mt-2 text-base italic text-muted-foreground">{e.city}{e.region ? ` / ${e.region}` : ""}</p>}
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
          {events.length > 2 && <Button variant="ghost" className="ml-auto mt-4 flex" onClick={() => setExpanded(!expanded)}>{expanded ? "Exibir menos" : "Exibir mais"}{expanded ? <ChevronUp /> : <ChevronDown />}</Button>}
        </section>
        {order && (
          <section className="border-t-8 border-muted px-6 py-6 sm:px-8" aria-label="Seu pedido">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">Seu pedido</h2>
              <span className="text-sm">{order.items.reduce((total, item) => total + item.quantity, 0)} {order.items.reduce((total, item) => total + item.quantity, 0) === 1 ? "item" : "itens"}</span>
            </div>
            <p className="mt-3 break-words text-sm text-muted-foreground">Código de rastreio: <strong className="text-foreground">{order.code ?? "gerando..."}</strong></p>
            <ul className="mt-5 divide-y divide-border">
              {order.items.map((it, i) => (
                <li key={i} className="flex items-start justify-between gap-4 py-4 text-sm">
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
