import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getCustomerTracking } from "@/lib/order-tracking.functions";
import { Search, Tag, Package, Truck, Navigation, CircleCheck, CircleHelp, Info } from "lucide-react";
import { StoreLogo } from "@/components/store/StoreLogo";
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

const steps = [
  { key: "pre", label: "Pré-postagem", icon: Tag, match: ["preparacao"] },
  { key: "postado", label: "Postado", icon: Package, match: ["enviado", "recebido_transportadora"] },
  { key: "transito", label: "Em trânsito", icon: Truck, match: ["transito", "distribuicao"] },
  { key: "saiu", label: "Saiu para entrega", icon: Navigation, match: ["saiu_entrega"] },
  { key: "entregue", label: "Entregue", icon: CircleCheck, match: ["entregue"] },
];
type Ev = { status: string; description: string; occurred_at: string; city: string | null; region: string | null };
type Result = { found: false } | { found: true; code: string; events: Ev[] } | null;

const navy = "#1f3a8a";

function Rastreio02() {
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
  const reached = events.reduce((max, e) => Math.max(max, steps.findIndex(s => s.match.includes(e.status))), -1);
  const showFound = !result || result.found;
  const title = !showFound ? "Etiqueta não encontrada" : reached >= 0 ? steps[reached]?.label ?? "" : "Produto encontrado e preparando para o envio";

  return (
    <div className="min-h-screen p-1 sm:p-1.5" style={{ background: "#f3f5f9", color: "#3b4256", fontFamily: "'Nunito Sans', 'Segoe UI', sans-serif" }}>
      <header className="flex items-center gap-6 rounded-md bg-white px-5 py-4 shadow-sm sm:gap-24">
        <StoreLogo className="h-14 w-14" />
        <h1 className="text-xl sm:text-2xl" style={{ color: "#2b3350" }}>Consulta Objetos SRO</h1>
      </header>

      <main className="mt-1 rounded-md bg-white px-5 py-10 shadow-sm sm:px-5">
        <div className="flex flex-col gap-3 px-0 sm:flex-row sm:items-center sm:px-6">
          <label htmlFor="obj" className="flex items-center gap-1 text-sm" style={{ color: "#3b4a6b" }}>
            Objeto <Info className="h-3.5 w-3.5 opacity-50" />
          </label>
          <textarea id="obj" rows={1} value={value} onChange={e => setValue(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); search(); } }}
            placeholder="MASV123456789000BR; MASV987654321000BR"
            className="h-8 flex-1 resize-y rounded-sm border px-2 py-1 text-sm outline-none"
            style={{ borderColor: navy, fontSize: 16 }} />
          <button onClick={search} disabled={loading}
            className="flex h-8 items-center justify-center gap-1.5 rounded px-4 text-xs font-bold text-white disabled:opacity-70"
            style={{ background: navy }}>
            <Search className="h-3.5 w-3.5" /> {loading ? "Pesquisando..." : "Pesquisar"}
          </button>
        </div>

        {order && (
          <div className="mt-8 rounded-md border px-5 py-5 sm:mx-6" style={{ borderColor: "#eef0f4" }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-base font-semibold" style={{ color: "#2b3350" }}>Seu pedido</p>
              <p className="text-sm">Código de rastreio:{" "}
                <strong className="tracking-wider" style={{ color: navy }}>{order.code ?? "gerando..."}</strong>
              </p>
            </div>
            <ul className="mt-3 divide-y text-sm" style={{ borderColor: "#eef0f4" }}>
              {order.items.map((it, i) => (
                <li key={i} className="flex justify-between gap-3 py-2">
                  <span>{it.quantity}x {it.title}</span>
                  <span className="whitespace-nowrap">{(it.price * it.quantity).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-right text-sm font-semibold" style={{ color: "#2b3350" }}>
              Total pago: {order.amount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </p>
          </div>
        )}

        <section className="mt-8 rounded-md border px-5 pb-5 pt-14" style={{ borderColor: "#eef0f4" }}>
          <div className="rounded-md border px-6 py-6" style={{ borderColor: "#eef0f4" }}>
            <p className="flex items-center gap-2 text-base" style={{ color: "#2b3350" }}>
              {showFound
                ? <CircleCheck className="h-5 w-5" style={{ color: navy }} />
                : <CircleHelp className="h-5 w-5 opacity-50" />}
              {title}
            </p>

            <div className="relative mx-auto mt-5 flex max-w-6xl justify-between">
              <div className="absolute left-[10%] right-[10%] top-[18px] h-0.5" style={{ background: "#dfe3ea" }} />
              {reached > 0 && <div className="absolute left-[10%] top-[18px] h-0.5" style={{ background: navy, width: `${(reached / 4) * 80}%` }} />}
              {steps.map((s, i) => {
                const on = i <= reached;
                return (
                  <div key={s.key} className="relative z-10 flex w-1/5 flex-col items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border bg-white"
                      style={{ borderColor: on ? navy : "#dfe3ea", color: on ? navy : "#9aa1b0" }}>
                      <s.icon className="h-4 w-4" />
                    </span>
                    <span className="text-center text-[11px] sm:text-xs" style={{ color: on ? navy : "#8a90a0" }}>{s.label}</span>
                  </div>
                );
              })}
            </div>

            {result?.found && events.length > 0 ? (
              <ul className="mx-auto mt-8 max-w-3xl space-y-3 text-sm">
                {events.map((e, i) => (
                  <li key={i} className="border-l-2 pl-3" style={{ borderColor: i === 0 ? navy : "#dfe3ea" }}>
                    <p className="font-semibold" style={{ color: "#2b3350" }}>{e.description}</p>
                    <p className="text-xs opacity-70">
                      {new Date(e.occurred_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
                      {e.city ? ` · ${e.city}${e.region ? `/${e.region}` : ""}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-10 text-center text-xs sm:text-sm" style={{ color: "#8a90a0" }}>
                {showFound
                  ? "Pedido localizado. Assim que o objeto for postado, as movimentações aparecem aqui."
                  : "Confira o código digitado. Objetos recém-postados podem levar algumas horas para aparecer no rastreamento."}
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
