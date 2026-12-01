import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getAdminAnalytics, type AdminAnalyticsReport } from "@/lib/admin-analytics.functions";
import { analyticsStart, analyticsEnd, inAnalyticsWindow, trafficSource, JOURNEY_LABELS, type AnalyticsPeriod } from "@/lib/analytics-rules";
import { Button } from "@/components/ui/button";
import { Activity, Banknote, Bot, CheckCircle2, Clock3, Eye, Globe, ReceiptText, ShoppingBag, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { currency } from "@/data/products";
import { GatewaySwitcher } from "@/components/admin/GatewaySwitcher";
import { PaymentReceiptLink } from "@/components/admin/PaymentReceiptLink";
import { presellJourney } from "@/lib/presell-journey";
import { checkoutOutcomes, entryCounts, scrollBands, type PanelVisitor } from "@/lib/admin-journey-panels";
import { productSales } from "@/lib/admin-product-sales";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [
    { title: "Visão geral das vendas | Lar Achadinhos" },
    { name: "description", content: "Resumo de visitantes, conversão, campanhas e pagamentos da Lar Achadinhos." },
    { property: "og:title", content: "Visão geral das vendas | Lar Achadinhos" },
    { property: "og:description", content: "Acompanhe o funil e os pagamentos da loja por período." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminOverview,
});

type PresenceRow = { session_id: string; stage: string; path: string | null; last_seen: string };
type OrderRow = {
  id: string;
  session_id: string | null;
  has_pix: boolean;
  payment_creation_state: string;
  payment_verified_at: string | null;
  status: string;
  amount: number;
  created_at: string;
  paid_at: string | null;
  items: unknown;
  customer: Record<string, unknown> | null;
};
type SessionRow = {
  session_id: string;
  visitor_id: string | null;
  browser: string | null;
  attribution: Record<string,string>;
  created_at: string;
  last_seen: string;
  entry_path: string | null;
  referrer: string | null;
  utm_source: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  ttclid: string | null;
  device: string | null;
  max_stage: string;
  stage_rank: number;
  max_scroll: number;
  seconds: number;
  country: string | null;
  region: string | null;
  city: string | null;
  is_bot: boolean | null;
};

/** Nome amigável da fonte de tráfego da visita. */
function fonteDaVisita(v: SessionRow): string { return trafficSource(v); }

/** "Cidade - UF (País)" da visita, quando já identificado. */
function localDaVisita(v: SessionRow): string {
  const base = [v.city, v.region].filter(Boolean).join(" - ");
  if (base && v.country) return `${base} (${v.country})`;
  return base || v.country || "Identificando…";
}
type EventRow = { name: string; session_id: string; created_at: string; path: string | null; order_id: string | null; source: string };

const STAGES: { id: string; label: string; hint: string }[] = [
  { id: "produto", label: "Na página do produto", hint: "Olhando o kit" },
  { id: "carrinho", label: "No carrinho", hint: "Já adicionou o produto" },
  { id: "checkout", label: "No checkout", hint: "Preenchendo os dados" },
  { id: "pagamento", label: "Na tela do Pix", hint: "Prontos para pagar" },
];

const PERIODS = [
  { id: "hoje", label: "Hoje" },
  { id: "2h", label: "Últimas 2 horas" },
  { id: "ontem", label: "Ontem" },
  { id: "7d", label: "Últimos 7 dias" },
  { id: "30d", label: "Últimos 30 dias" },
] as const;
type PeriodId = (typeof PERIODS)[number]["id"];



function hora(value: string) {
  return new Date(value).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "America/Sao_Paulo" });
}

function tempo(segundos: number) {
  const s = Math.max(0, Math.round(segundos));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}min ${r.toString().padStart(2, "0")}s`;
}

function pct(part: number, total: number) {
  if (!total) return "0%";
  return `${Math.round((part / total) * 100)}%`;
}

/** Porcentagem com uma casa decimal abaixo de 10%, para taxas pequenas não virarem "0%". */
function pctFino(part: number, total: number) {
  if (!total) return "0%";
  const valor = (part / total) * 100;
  if (valor >= 10) return `${Math.round(valor)}%`;
  return `${valor.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

function AdminOverview() {
  const [period, setPeriod] = useState<PeriodId>("hoje");
  const fetchAnalytics = useServerFn(getAdminAnalytics);
  const report = useQuery({
    queryKey: ["admin", "analytics", period], staleTime: 5_000, refetchInterval: 30_000,
    queryFn: async () => {
      const raw = await fetchAnalytics({ data: { period: period as AnalyticsPeriod } });
      return JSON.parse(raw) as AdminAnalyticsReport;
    },
  });
  const since = report.data?.since ?? analyticsStart(period as AnalyticsPeriod).toISOString();
  const until = report.data?.until ?? analyticsEnd(period as AnalyticsPeriod).toISOString();
  const admin = { isLoading: report.isLoading, data: !report.error };
  const presence = { data: report.data?.presence as PresenceRow[] | undefined };

  if (admin.isLoading) {
    return <p className="text-[13px] text-muted-foreground">Carregando o painel...</p>;
  }
  if (admin.data !== true) {
    return (
      <p className="rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
        Não foi possível atualizar os dados. Nenhum número foi estimado; tente novamente.
      </p>
    );
  }

  const online = presence.data ?? [];
  const periodLabel = PERIODS.find((p) => p.id === period)?.label ?? "Hoje";
  const ov = report.data!.overview;
  const { faturamentoPeriodo, conversaoPeriodo, ticketMedio, vendasPorProduto, total, chegouCheckout, base, funil, abandono, tempoMedio, rolagemMedia, faixas, rejeicao, checkoutDiag, entradas, origensVisita, fontes, maxFonte, totalBots, locais, maxLocal, devices, acoesLista, passosLista, errosCampo, origens } = ov;
  const pedidosPeriodo = ov.pedidosRecentes;

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase text-brand">Desempenho da loja</p>
          <GatewaySwitcher />
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Sua operação em um só lugar</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">Vendas, visitantes e pontos de abandono atualizados automaticamente.</p>
        </div>
        <div className="inline-flex w-full gap-1 overflow-x-auto rounded-lg border border-border bg-background p-1 sm:w-auto">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`h-9 shrink-0 rounded-md px-3 text-[11px] font-bold transition-colors ${period === p.id ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <MetricCard icon={Users} title="Visitantes" value={String(total)} hint={periodLabel} />
        <MetricCard icon={ShoppingBag} title="Chegaram ao checkout" value={String(chegouCheckout)} hint={`${pct(chegouCheckout, total)} das visitas`} />
        <MetricCard icon={ReceiptText} title="Pix gerados" value={String(ov.pedidosCount)} hint={periodLabel} />
        <MetricCard icon={CheckCircle2} title="Pix pagos" value={String(ov.pagosCount)} hint={`${conversaoPeriodo}% dos gerados`} success />
        <MetricCard icon={Banknote} title="Faturamento" value={currency(faturamentoPeriodo)} hint={`Recebido ${periodLabel.toLowerCase()}`} success />
        <MetricCard icon={Activity} title="Conversão da loja" value={pctFino(ov.paidVisitorsCount, total)} hint="Visitantes que pagaram ÷ visitantes" />
      </section>

      <section aria-labelledby="product-sales-title" className="border-y border-border py-5">
        <div className="flex items-center gap-2">
          <ShoppingBag className="size-4 text-brand" />
          <h2 id="product-sales-title" className="font-display text-lg font-bold">Vendas por produto</h2>
        </div>
        <p className="mt-1 text-[12px] text-muted-foreground">Pagamentos aprovados · {periodLabel} · Todas as variantes</p>
        {vendasPorProduto.length === 0 ? (
          <p className="py-6 text-[13px] text-muted-foreground">Nenhuma venda aprovada neste período.</p>
        ) : (
          <table className="mt-4 w-full text-[13px]">
            <thead className="text-[11px] text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="pb-3 text-left font-medium">Produto</th>
                <th scope="col" className="pb-3 pl-3 text-right font-medium">Unidades vendidas</th>
                <th scope="col" className="pb-3 pl-3 text-right font-medium">Pedidos pagos</th>
              </tr>
            </thead>
            <tbody>
              {vendasPorProduto.map((row) => (
                <tr key={row.name} className="border-b border-border last:border-0">
                  <th scope="row" className="py-3 text-left font-medium">{row.name}</th>
                  <td className="py-3 pl-3 text-right font-bold tabular-nums">{row.units}</td>
                  <td className="py-3 pl-3 text-right tabular-nums">{row.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <MetricCard icon={Eye} title="Abriram a verificação" value={String(ov.verificationViews)} hint={periodLabel} />
        <MetricCard icon={CheckCircle2} title="Concluíram a verificação" value={String(ov.verificationCompleted)} hint={periodLabel} />
        <MetricCard icon={Users} title="Abriram o produto" value={String(ov.viewContent)} hint={periodLabel} />
      </section>

      <section className="admin-card p-4 sm:p-6">
        <div className="flex items-center gap-2">
          <Globe className="size-4 text-brand" />
          <h2 className="font-display text-lg font-bold">De onde vêm seus visitantes</h2>
        </div>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Fonte do clique, localização e dispositivo — {periodLabel.toLowerCase()}.
        </p>

        {total === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            Ainda sem visitas neste período.
          </p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/30 px-3 py-1 text-[11px] font-semibold">
                <Globe className="size-3 text-brand" /> {total} visita{total === 1 ? "" : "s"}
              </span>
              {devices.slice(0, 3).map(([device, count]) => (
                <span
                  key={device}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/30 px-3 py-1 text-[11px] font-semibold"
                >
                  {device} · {count}
                </span>
              ))}
              <span
                className={
                  totalBots > 0
                    ? "inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold text-amber-300"
                    : "inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/30 px-3 py-1 text-[11px] font-semibold"
                }
              >
                <Bot className="size-3" /> {totalBots > 0 ? `${totalBots} acessos de robôs/testes excluídos` : "Nenhum robô"}
              </span>
            </div>

            <div className="mt-4 grid gap-6 lg:grid-cols-2">
              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold">Fontes de tráfego</h3>
                <div className="mt-3 space-y-2.5">
                  {fontes.map((f) => (
                    <div key={f.fonte}>
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="flex min-w-0 items-center gap-1.5 font-semibold">
                          <span className="truncate">{f.fonte}</span>
                          {f.bots > 0 && (
                            <span className="shrink-0 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                              {f.bots} bot{f.bots > 1 ? "s" : ""}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {f.visitas} · {pct(f.visitas, total)}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${Math.max((f.visitas / maxFonte) * 100, 3)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold">Locais</h3>
                <div className="mt-3 space-y-2.5">
                  {locais.map(([local, count]) => (
                    <div key={local}>
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="min-w-0 truncate font-semibold">{local}</span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {count} · {pct(count, total)}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${Math.max((count / maxLocal) * 100, 3)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="admin-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-50" /><span className="relative inline-flex size-2.5 rounded-full bg-success" /></span>
                <h2 className="font-display text-lg font-bold">Pessoas online agora</h2>
              </div>
              <p className="mt-1 text-[12px] text-muted-foreground">Atualiza a cada 8 segundos</p>
            </div>
            <p className="text-4xl font-bold tabular-nums">{online.length}</p>
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {STAGES.map((stage) => {
            const people = online.filter((p) => p.stage === stage.id);
            const hot = stage.id === "checkout" || stage.id === "pagamento";
            return (
              <div
                key={stage.id}
                className={`rounded-lg border p-3 ${
                  people.length > 0 && hot ? "border-brand/50 bg-brand/10" : "border-border bg-muted/25"
                }`}
              >
                <p className="flex items-center gap-2 text-[13px] font-semibold">
                  <span
                    className={`h-2 w-2 rounded-full ${people.length ? "bg-emerald-500" : "bg-border"}`}
                  />
                  {stage.label}
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums">{people.length}</p>
                <p className="text-[11px] text-muted-foreground">{stage.hint}</p>
              </div>
            );
          })}
          </div>
        </div>

        <div className="admin-card p-5 sm:p-6">
          <div className="flex items-center gap-2"><Clock3 className="size-4 text-brand" /><h2 className="font-display text-lg font-bold">Qualidade das visitas</h2></div>
          <p className="mt-1 text-[12px] text-muted-foreground">Comportamento no período selecionado</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <CompactStat label="Tempo médio" value={tempo(tempoMedio)} />
            <CompactStat label="Rolagem média" value={`${Math.round(rolagemMedia)}%`} />
            <CompactStat label="Saída rápida" value={pct(rejeicao, total)} />
            <CompactStat label="Ticket médio" value={currency(ticketMedio)} />
          </div>
        </div>
      </section>

      <section className="admin-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold">Jornada dos visitantes</h2>
            <p className="text-[12px] text-muted-foreground">
              Quem entrou, até onde olhou, quanto tempo ficou e onde desistiu.
            </p>
          </div>
        </div>

        <p className="mt-2 text-[12px] text-muted-foreground">{total} visitantes · {ov.sessionsCount} sessões · horários de Brasília</p>
        {report.isLoading ? (
          <p className="mt-4 text-[13px] text-muted-foreground">Carregando os dados...</p>
        ) : total === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            Ainda sem visitas registradas neste período. Os dados começam a aparecer assim que alguém abrir a loja.
          </p>
        ) : (
          <div className="mt-4 space-y-5">
            <div>
              <h3 className="font-display text-sm font-bold">Caminho até a compra</h3>
              <p className="mt-1 text-[12px] text-muted-foreground">Conclusão entre quem iniciou: {pct(ov.presellCompleted, ov.presellStarted)} · {Math.max(base - ov.presellCompleted - ov.presellAbandoned, 0)} em acompanhamento</p>
              <div className="mt-2 space-y-2">
                {funil.map((step, i) => {
                  const anterior = funil.slice(0, i).filter(s => !s.branch).at(-1)?.value ?? step.value;
                  const perdeu = Math.max(anterior - step.value, 0);
                  return (
                    <div key={step.label} className="rounded-lg border border-border bg-muted/20 p-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-[13px] font-semibold">{step.label}</p>
                        <p className="text-[13px] font-bold tabular-nums">
                          {step.value}{" "}
                          <span className="text-[11px] font-semibold text-muted-foreground">
                            ({pct(step.value, step.base)})
                          </span>
                        </p>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${step.base ? Math.round((step.value / step.base) * 100) : 0}%` }}
                        />
                      </div>
                      {i > 0 && (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {"note" in step && step.note ? step.note : step.branch ? "Abandono após 30 minutos de inatividade" : perdeu > 0
                            ? `${perdeu} não chegaram a esta etapa`
                            : "Etapas independentes por visitante"}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="min-w-0 grid gap-4 lg:grid-cols-2">
              <Panel title="Onde eles pararam" hint="Última etapa alcançada; exclui compradores pagos">
                {abandono.map((a) => (
                  <Row key={a.label} label={a.label} value={`${a.value} (${pct(a.value, total)})`} />
                ))}
              </Panel>

              <Panel title="Até onde eles olham" hint={`Página do produto, entre as ${ov.rolagemBase} pessoas que chegaram nela`}>
                {faixas.map((f) => (
                  <Row key={f.label} label={f.label} value={`${f.value} (${pct(f.value, ov.rolagemBase)})`} />
                ))}
              </Panel>

              <Panel title="Por onde entraram" hint="Primeiro endereço aberto na loja">
                {entradas.map(([path, count]) => (
                  <Row key={path} label={path} value={`${count} (${pct(count, total)})`} />
                ))}
              </Panel>

              <Panel title="Aparelhos" hint="Celular, tablet ou computador">
                {devices.map(([name, count]) => (
                  <Row key={name} label={name} value={`${count} (${pct(count, total)})`} />
                ))}
              </Panel>

              <Panel
                title="Passo a passo do checkout"
                hint="Pessoas diferentes que chegaram a cada passo (de cima para baixo)"
              >
                {passosLista.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">
                    Ainda sem dados — começa a contar nas próximas visitas.
                  </p>
                ) : (
                  passosLista.map((p) => <Row key={p.name} label={p.label} value={String(p.value)} />)
                )}
              </Panel>

              <Panel title="Campos que deram erro" hint="Onde o aviso vermelho apareceu">
                {errosCampo.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">Nenhum erro de campo no período.</p>
                ) : (
                  errosCampo.map((e) => <Row key={e.campo} label={e.campo} value={String(e.value)} />)
                )}
              </Panel>

              <Panel title="Ações registradas" hint="Visitantes diferentes por ação na loja">
                {acoesLista.map((a) => (
                  <Row key={a.name} label={a.label} value={`${a.value} (${pct(a.value, total)})`} />
                ))}
              </Panel>

              <Panel title="De onde vêm as visitas" hint="Campanha ou origem do clique">
                {origensVisita.map((o) => (
                  <Row
                    key={o.chave}
                    label={`${o.campanha} · ${o.fonte}`}
                    value={`${o.visitas} visitas · ${o.checkout} checkout · ${o.pix} Pix`}
                  />
                ))}
              </Panel>

              <Panel
                title="O que acontece no checkout"
                hint={`${ov.noCheckoutCount} pessoas chegaram ao checkout neste período`}
              >
                {checkoutDiag.map((d) => (
                  <Row
                    key={d.label}
                    label={`${d.label} · ${d.hint}`}
                    value={`${d.value} (${pct(d.value, ov.noCheckoutCount)})`}
                  />
                ))}
              </Panel>

            </div>
          </div>
        )}
      </section>

      <section className="admin-card overflow-hidden">
        <div className="border-b border-border p-5">
          <h2 className="font-display text-lg font-bold">Campanhas que geram vendas</h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Compare visitas, Pix gerados, pagamentos e faturamento por origem.
        </p>
        </div>
        {origens.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            Ainda sem pedidos com origem registrada.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-muted/60 text-[11px] uppercase text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Origem / campanha</th>
                  <th className="px-3 py-2">Anúncio</th>
                  <th className="px-3 py-2">Pix gerados</th>
                  <th className="px-3 py-2">Pagos</th>
                  <th className="px-3 py-2">Faturamento</th>
                </tr>
              </thead>
              <tbody>
                {origens.map((linha) => (
                  <tr key={linha.chave} className="border-t border-border">
                    <td className="px-3 py-2">
                      <span className="font-semibold">{linha.campanha}</span>
                      <span className="block text-[11px] text-muted-foreground">{linha.fonte}</span>
                    </td>
                    <td className="px-3 py-2 text-[12px] text-muted-foreground">{linha.anuncio}</td>
                    <td className="px-3 py-2 tabular-nums">{linha.gerados}</td>
                    <td className="px-3 py-2 tabular-nums">{linha.pagos}</td>
                    <td className="px-3 py-2 tabular-nums">{currency(linha.valorPago)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-card overflow-hidden">
        <div className="border-b border-border p-5"><h2 className="font-display text-lg font-bold">Últimos Pix gerados</h2><p className="mt-1 text-[12px] text-muted-foreground">Pedidos de {periodLabel.toLowerCase()}, do mais recente para o mais antigo.</p></div>
        {ov.pedidosCount === 0 ? (

          <p className="mt-3 rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            Nenhum Pix gerado ainda. Assim que alguém finalizar o pedido, aparece aqui.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-muted/60 text-[11px] uppercase text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Hora</th>
                  <th className="px-3 py-2">Cliente</th>
                  <th className="px-3 py-2">Valor</th>
                  <th className="px-3 py-2">Situação</th>
                  <th className="px-3 py-2">Comprovante</th>
                </tr>
              </thead>
              <tbody>
                {pedidosPeriodo.slice(0, 25).map((order) => (
                  <tr key={order.id} className="border-t border-border">
                    <td className="px-3 py-2 tabular-nums">{hora(order.created_at)}</td>
                    <td className="px-3 py-2">
                      {(order.customer?.["nome"] as string | undefined) ?? "Visitante"}
                    </td>
                    <td className="px-3 py-2 tabular-nums">{currency(Number(order.amount || 0))}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          order.status === "pago"
                            ? "bg-emerald-500/15 text-emerald-600"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {order.status === "pago" && order.payment_verified_at ? "Pago confirmado" : order.status === "pago" ? "Pago histórico sem verificação" : order.status === "gerado" ? "Pix gerado" : order.status}
                      </span>
                    </td>
                    <td className="px-3 py-2"><PaymentReceiptLink orderId={order.id} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

    </div>
  );
}

function MetricCard({ icon: Icon, title, value, hint, success = false }: { icon: typeof Eye; title: string; value: string; hint: string; success?: boolean }) {
  return (
    <div className="admin-card flex min-h-32 flex-col justify-between p-4">
      <div className="flex items-start justify-between gap-2"><p className="text-[11px] font-bold uppercase text-muted-foreground">{title}</p><Icon className={`size-4 ${success ? "text-success" : "text-brand"}`} /></div>
      <div className="mt-4"><p className="text-xl font-bold tabular-nums xl:text-2xl">{value}</p><p className="mt-1 text-[10px] text-muted-foreground">{hint}</p></div>
    </div>
  );
}

function CompactStat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border border-border bg-muted/20 p-3"><p className="text-[10px] font-bold uppercase text-muted-foreground">{label}</p><p className="mt-2 text-lg font-bold tabular-nums">{value}</p></div>;
}

function Panel({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-border bg-muted/20 p-4">
      <p className="text-[13px] font-bold">{title}</p>
      <p className="text-[11px] text-muted-foreground">{hint}</p>
      <div className="mt-2 space-y-1">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3 border-t border-border/60 pt-1 text-[12px] first:border-0 first:pt-0">
      <span className="min-w-0 break-words text-muted-foreground">{label}</span>
      <span className="max-w-[58%] shrink-0 break-words text-right font-semibold tabular-nums">{value}</span>
    </div>
  );
}
