import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { currency } from "@/data/products";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminOverview,
});

type PresenceRow = { session_id: string; stage: string; path: string | null; last_seen: string };
type OrderRow = {
  id: string;
  status: string;
  amount: number;
  created_at: string;
  paid_at: string | null;
  items: unknown;
  customer: Record<string, unknown> | null;
};
type SessionRow = {
  session_id: string;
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
};
type EventRow = { name: string; session_id: string; created_at: string };

const STAGES: { id: string; label: string; hint: string }[] = [
  { id: "produto", label: "Na página do produto", hint: "Olhando o kit" },
  { id: "carrinho", label: "No carrinho", hint: "Já adicionou o produto" },
  { id: "checkout", label: "No checkout", hint: "Preenchendo os dados" },
  { id: "pagamento", label: "Na tela do Pix", hint: "Prontos para pagar" },
];

const PERIODS = [
  { id: "hoje", label: "Hoje" },
  { id: "2d", label: "Últimos 2 dias" },
  { id: "7d", label: "Últimos 7 dias" },
  { id: "30d", label: "Últimos 30 dias" },
] as const;
type PeriodId = (typeof PERIODS)[number]["id"];

function periodStart(period: PeriodId): Date {
  const d = new Date();
  if (period === "hoje") {
    d.setHours(0, 0, 0, 0);
    return d;
  }
  const days = period === "2d" ? 2 : period === "7d" ? 7 : 30;
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}


function hora(value: string) {
  return new Date(value).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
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

function AdminOverview() {
  const [period, setPeriod] = useState<PeriodId>("hoje");
  const since = periodStart(period).toISOString();

  const admin = useQuery({
    queryKey: ["admin", "claim"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("claim_admin");
      if (error) throw error;
      return data === true;
    },
  });

  const presence = useQuery({
    enabled: admin.data === true,
    queryKey: ["admin", "presence"],
    refetchInterval: 8000,
    queryFn: async (): Promise<PresenceRow[]> => {
      const sinceOnline = new Date(Date.now() - 70_000).toISOString();
      const { data, error } = await supabase
        .from("presence")
        .select("session_id, stage, path, last_seen")
        .gte("last_seen", sinceOnline)
        .order("last_seen", { ascending: false });
      if (error) throw error;
      return (data ?? []) as PresenceRow[];
    },
  });

  const orders = useQuery({
    enabled: admin.data === true,
    queryKey: ["admin", "orders"],
    refetchInterval: 10_000,
    queryFn: async (): Promise<OrderRow[]> => {
      const { data, error } = await supabase
        .from("pix_orders")
        .select("id, status, amount, created_at, paid_at, items, customer")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as OrderRow[];
    },
  });

  const sessions = useQuery({
    enabled: admin.data === true,
    queryKey: ["admin", "sessions", period],
    refetchInterval: 15_000,
    queryFn: async (): Promise<SessionRow[]> => {
      const { data, error } = await supabase
        .from("analytics_sessions")
        .select(
          "session_id, created_at, last_seen, entry_path, referrer, utm_source, utm_campaign, utm_content, ttclid, device, max_stage, stage_rank, max_scroll, seconds",
        )
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(5000);
      if (error) throw error;
      return (data ?? []) as SessionRow[];
    },
  });

  const events = useQuery({
    enabled: admin.data === true,
    queryKey: ["admin", "events", period],
    refetchInterval: 15_000,
    queryFn: async (): Promise<EventRow[]> => {
      const { data, error } = await supabase
        .from("analytics_events")
        .select("name, session_id, created_at")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(10000);
      if (error) throw error;
      return (data ?? []) as EventRow[];
    },
  });

  if (admin.isLoading) {
    return <p className="text-[13px] text-muted-foreground">Carregando o painel...</p>;
  }
  if (admin.data !== true) {
    return (
      <p className="rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
        Sua conta ainda não tem permissão de administrador. Peça para quem criou o painel liberar seu acesso.
      </p>
    );
  }

  const online = presence.data ?? [];
  const list = orders.data ?? [];
  const visitas = sessions.data ?? [];
  const acoes = events.data ?? [];

  const inicio = new Date(since);
  const periodLabel = PERIODS.find((p) => p.id === period)?.label ?? "Hoje";

  // Tudo abaixo respeita o período escolhido (Hoje / 2 / 7 / 30 dias)
  const pedidosPeriodo = list.filter((o) => new Date(o.created_at) >= inicio);
  const pagosPeriodo = list.filter((o) => o.paid_at && new Date(o.paid_at) >= inicio);
  const faturamentoPeriodo = pagosPeriodo.reduce((acc, o) => acc + Number(o.amount || 0), 0);
  const conversaoPeriodo = pedidosPeriodo.length
    ? Math.round((pagosPeriodo.length / pedidosPeriodo.length) * 100)
    : 0;
  const ticketMedio = pagosPeriodo.length ? faturamentoPeriodo / pagosPeriodo.length : 0;


  // ── Funil de etapas alcançadas por visitante ──────────────────────
  const total = visitas.length;
  const sessionsComCarrinho = new Set(
    acoes.filter((a) => a.name === "AddToCart").map((a) => a.session_id),
  );
  const chegouCarrinho = visitas.filter(
    (v) => v.stage_rank >= 2 || sessionsComCarrinho.has(v.session_id),
  ).length;
  const chegouCheckout = visitas.filter((v) => v.stage_rank >= 3).length;
  const chegouPix = visitas.filter((v) => v.stage_rank >= 4).length;
  const funil = [
    { label: "Abriram a oferta", value: total, base: total },
    { label: "Foram ao carrinho", value: chegouCarrinho, base: total },
    { label: "Chegaram no checkout", value: chegouCheckout, base: total },
    { label: "Viram a tela do Pix", value: chegouPix, base: total },
    { label: "Pix gerado", value: pedidosPeriodo.length, base: total },
    { label: "Pix pago", value: pagosPeriodo.length, base: total },
  ];

  // Onde cada visitante parou (última etapa vista)
  const abandono = STAGES.map((s) => ({
    label: s.label,
    value: visitas.filter((v) => v.max_stage === s.id).length,
  }));

  // Rolagem e tempo
  const comTempo = visitas.filter((v) => v.seconds > 0);
  const tempoMedio = comTempo.length
    ? comTempo.reduce((a, v) => a + v.seconds, 0) / comTempo.length
    : 0;
  const rolagemMedia = total ? visitas.reduce((a, v) => a + v.max_scroll, 0) / total : 0;
  const faixas = [
    { label: "Só o topo (até 25%)", value: visitas.filter((v) => v.max_scroll < 25).length },
    {
      label: "Metade da página (25-50%)",
      value: visitas.filter((v) => v.max_scroll >= 25 && v.max_scroll < 50).length,
    },
    {
      label: "Boa parte (50-75%)",
      value: visitas.filter((v) => v.max_scroll >= 50 && v.max_scroll < 75).length,
    },
    { label: "Até o fim (75-100%)", value: visitas.filter((v) => v.max_scroll >= 75).length },
  ];
  const sessionsComIntencao = new Set(
    acoes
      .filter((a) => ["AddToCart", "InitiateCheckout", "PlaceAnOrder"].includes(a.name))
      .map((a) => a.session_id),
  );
  const rejeicao = visitas.filter(
    (v) => v.seconds < 10 && v.max_scroll < 25 && !sessionsComIntencao.has(v.session_id),
  ).length;

  // ── Diagnóstico do checkout: quem chegou lá e por onde travou ──────
  const setDe = (name: string) =>
    new Set(acoes.filter((a) => a.name === name).map((a) => a.session_id));
  const comPedido = setDe("PlaceAnOrder");
  const comPagamento = setDe("AddPaymentInfo");
  const noCheckout = visitas.filter((v) => v.stage_rank >= 3);
  const travouNoFormulario = noCheckout.filter(
    (v) => !comPedido.has(v.session_id) && !comPagamento.has(v.session_id),
  );
  const tentouPagarSemPix = noCheckout.filter(
    (v) => comPagamento.has(v.session_id) && !comPedido.has(v.session_id),
  );
  const gerouPix = noCheckout.filter((v) => comPedido.has(v.session_id));
  const mediaSeg = (arr: SessionRow[]) =>
    arr.length ? arr.reduce((a, v) => a + v.seconds, 0) / arr.length : 0;
  const checkoutDiag = [
    {
      label: "Preencheram e geraram o Pix",
      value: gerouPix.length,
      hint: `tempo médio ${tempo(mediaSeg(gerouPix))}`,
    },
    {
      label: "Clicaram em pagar mas o Pix falhou",
      value: tentouPagarSemPix.length,
      hint: `tempo médio ${tempo(mediaSeg(tentouPagarSemPix))}`,
    },
    {
      label: "Desistiram no formulário de endereço",
      value: travouNoFormulario.length,
      hint: `tempo médio ${tempo(mediaSeg(travouNoFormulario))}`,
    },
  ];



  // Por onde entraram
  const entradaMap = new Map<string, number>();
  for (const v of visitas) {
    const key = v.entry_path && v.entry_path.trim() ? v.entry_path : "/";
    entradaMap.set(key, (entradaMap.get(key) ?? 0) + 1);
  }
  const entradas = [...entradaMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);

  // De onde vieram (campanha / anúncio / referência)
  const origemMap = new Map<
    string,
    { chave: string; campanha: string; fonte: string; visitas: number; checkout: number; pix: number }
  >();
  for (const v of visitas) {
    const temTtclid = Boolean(v.ttclid);
    const fonte = v.utm_source || (temTtclid ? "tiktok" : v.referrer || "direto / sem parâmetro");
    const campanha = v.utm_campaign || (temTtclid ? "TikTok (sem nome)" : "Sem campanha");
    const chave = `${fonte}|${campanha}`;
    const atual = origemMap.get(chave) ?? { chave, campanha, fonte, visitas: 0, checkout: 0, pix: 0 };
    atual.visitas += 1;
    if (v.stage_rank >= 3) atual.checkout += 1;
    if (v.stage_rank >= 4) atual.pix += 1;
    origemMap.set(chave, atual);
  }
  const origensVisita = [...origemMap.values()].sort((a, b) => b.visitas - a.visitas).slice(0, 10);

  // Aparelhos
  const deviceMap = new Map<string, number>();
  for (const v of visitas) {
    const key = v.device && v.device.trim() ? v.device : "Não identificado";
    deviceMap.set(key, (deviceMap.get(key) ?? 0) + 1);
  }
  const devices = [...deviceMap.entries()].sort((a, b) => b[1] - a[1]);

  // Ações registradas (visitantes distintos por ação)
  const acaoMap = new Map<string, Set<string>>();
  for (const e of acoes) {
    const set = acaoMap.get(e.name) ?? new Set<string>();
    set.add(e.session_id);
    acaoMap.set(e.name, set);
  }
  const ACAO_LABEL: Record<string, string> = {
    ViewContent: "Viram o produto",
    ClickButton: "Clicaram em um botão",
    AddToCart: "Adicionaram ao carrinho",
    InitiateCheckout: "Iniciaram o checkout",
    AddPaymentInfo: "Escolheram o pagamento",
    PlaceAnOrder: "Fizeram o pedido (Pix gerado)",
    CompletePayment: "Pagaram",
  };
  const acoesLista = Object.keys(ACAO_LABEL)
    .map((name) => ({ name, label: ACAO_LABEL[name] ?? name, value: acaoMap.get(name)?.size ?? 0 }))
    .filter((a) => a.value > 0 || ["ViewContent", "AddToCart", "InitiateCheckout", "PlaceAnOrder"].includes(a.name));

  // Passo a passo do checkout: onde cada pessoa parou, campo por campo.
  const PASSO_LABEL: [string, string][] = [
    ["Etapa:checkout_aberto", "Abriram o checkout"],
    ["Etapa:aviso_endereco_mostrado", "Viram o aviso de endereço"],
    ["Etapa:aviso_endereco_clicado", "Tocaram em Preencher endereço"],
    ["Etapa:endereco_aberto", "Abriram o formulário de endereço"],
    ["Campo:nome", "Escreveram o nome"],
    ["Campo:telefone", "Escreveram o telefone"],
    ["Campo:cep", "Escreveram o CEP"],
    ["Etapa:cep_encontrado", "CEP preencheu o endereço"],
    ["Etapa:cep_nao_encontrado", "CEP não encontrado"],
    ["Campo:numero", "Escreveram o número da casa"],
    ["Campo:email", "Escreveram o e-mail (opcional)"],
    ["Campo:cpf", "Escreveram o CPF (opcional)"],
    ["Etapa:endereco_salvo", "Salvaram o endereço"],
    ["Etapa:endereco_recusado", "Salvar recusado (faltou campo)"],
    ["Etapa:pedido_clicado", "Tocaram em Fazer pedido"],
    ["Etapa:pedido_travado_no_endereco", "Travaram no endereço ao pedir"],
    ["Etapa:sem_frete", "Sem frete escolhido"],
    ["Etapa:pix_gerado", "Pix gerado"],
    ["Etapa:pix_falhou", "Falha ao gerar o Pix"],
    ["Etapa:pix_copiado", "Copiaram o código Pix"],
  ];
  const passosLista = PASSO_LABEL.map(([name, label]) => ({
    name,
    label,
    value: acaoMap.get(name)?.size ?? 0,
  })).filter((p) => p.value > 0);
  const errosCampo = [...acaoMap.entries()]
    .filter(([name]) => name.startsWith("ErroCampo:"))
    .map(([name, set]) => ({ campo: name.replace("ErroCampo:", ""), value: set.size }))
    .sort((a, b) => b.value - a.value);

  // Origem dos pedidos (Pix)
  const origensMap = new Map<
    string,
    { chave: string; fonte: string; campanha: string; anuncio: string; gerados: number; pagos: number; valorPago: number }
  >();
  for (const order of pedidosPeriodo) {
    const c = order.customer ?? {};
    const texto = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");
    const temTtclid = Boolean(texto(c["ttclid"]));
    const fonte = texto(c["utm_source"]) || (temTtclid ? "tiktok" : "direto / sem parâmetro");
    const campanha = texto(c["utm_campaign"]) || (temTtclid ? "TikTok (sem nome de campanha)" : "Sem campanha");
    const anuncio = texto(c["utm_content"]) || texto(c["src"]) || (temTtclid ? "identificado pelo ttclid" : "—");
    const chave = `${fonte}|${campanha}|${anuncio}`;
    const atual =
      origensMap.get(chave) ?? { chave, fonte, campanha, anuncio, gerados: 0, pagos: 0, valorPago: 0 };
    atual.gerados += 1;
    if (order.status === "pago") {
      atual.pagos += 1;
      atual.valorPago += Number(order.amount || 0);
    }
    origensMap.set(chave, atual);
  }
  const origens = [...origensMap.values()].sort((a, b) => b.gerados - a.gerados);

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
          Pessoas na loja agora
        </h2>
        <p className="mt-1 text-3xl font-bold">
          {online.length} <span className="text-base font-semibold text-muted-foreground">online</span>
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STAGES.map((stage) => {
            const people = online.filter((p) => p.stage === stage.id);
            const hot = stage.id === "checkout" || stage.id === "pagamento";
            return (
              <div
                key={stage.id}
                className={`rounded-xl border p-3 ${
                  people.length > 0 && hot ? "border-brand bg-brand/5" : "border-border bg-background"
                }`}
              >
                <p className="flex items-center gap-2 text-[13px] font-semibold">
                  <span
                    className={`h-2 w-2 rounded-full ${people.length ? "bg-emerald-500" : "bg-border"}`}
                  />
                  {stage.label}
                </p>
                <p className="mt-1 text-2xl font-bold">{people.length}</p>
                <p className="text-[11px] text-muted-foreground">{stage.hint}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-background/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
              Analytics da loja
            </h2>
            <p className="text-[12px] text-muted-foreground">
              Quem entrou, até onde olhou, quanto tempo ficou e onde desistiu.
            </p>
          </div>
          <div className="flex gap-1 rounded-full bg-muted p-1">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  period === p.id ? "bg-brand text-white" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {sessions.isLoading ? (
          <p className="mt-4 text-[13px] text-muted-foreground">Carregando os dados...</p>
        ) : total === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            Ainda sem visitas registradas neste período. Os dados começam a aparecer assim que alguém abrir a loja.
          </p>
        ) : (
          <div className="mt-4 space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Card title="Visitantes" value={String(total)} hint="Pessoas diferentes" />
              <Card title="Tempo médio na loja" value={tempo(tempoMedio)} hint="Tempo com a página aberta" />
              <Card
                title="Rolagem média"
                value={`${Math.round(rolagemMedia)}%`}
                hint="Quanto da página eles veem"
              />
              <Card
                title="Saem na hora"
                value={pct(rejeicao, total)}
                hint={`${rejeicao} saíram em menos de 10s`}
              />
            </div>

            <div>
              <h3 className="text-[13px] font-bold">Caminho até a compra</h3>
              <div className="mt-2 space-y-2">
                {funil.map((step, i) => {
                  const anterior = i > 0 ? funil[i - 1]!.value : step.value;
                  const perdeu = Math.max(anterior - step.value, 0);
                  return (
                    <div key={step.label} className="rounded-xl border border-border bg-background p-3">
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
                          {perdeu > 0
                            ? `${perdeu} desistiram nesta passagem`
                            : "Ninguém desistiu nesta passagem"}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="Onde eles pararam" hint="Última etapa que cada visitante viu">
                {abandono.map((a) => (
                  <Row key={a.label} label={a.label} value={`${a.value} (${pct(a.value, total)})`} />
                ))}
              </Panel>

              <Panel title="Até onde eles olham" hint="Parte da página vista antes de sair">
                {faixas.map((f) => (
                  <Row key={f.label} label={f.label} value={`${f.value} (${pct(f.value, total)})`} />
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
                hint={`${noCheckout.length} pessoas chegaram ao checkout neste período`}
              >
                {checkoutDiag.map((d) => (
                  <Row
                    key={d.label}
                    label={`${d.label} · ${d.hint}`}
                    value={`${d.value} (${pct(d.value, noCheckout.length)})`}
                  />
                ))}
              </Panel>

            </div>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
          Dinheiro — {periodLabel.toLowerCase()}
        </h2>
        <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Card title="Pix gerados" value={String(pedidosPeriodo.length)} hint={periodLabel} />
          <Card title="Pix pagos" value={String(pagosPeriodo.length)} hint={`Pagos ${periodLabel.toLowerCase()}`} />
          <Card title="Faturamento" value={currency(faturamentoPeriodo)} hint={`Recebido ${periodLabel.toLowerCase()}`} />
          <Card title="Conversão" value={`${conversaoPeriodo}%`} hint="Pagos ÷ Pix gerados" />
          <Card title="Ticket médio" value={currency(ticketMedio)} hint="Valor médio por venda paga" />
        </div>
      </section>


      <section>
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
          De onde vêm seus Pix
        </h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Origem do clique guardada junto com cada pedido (campanha e anúncio do TikTok).
        </p>
        {origens.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            Ainda sem pedidos com origem registrada.
          </p>
        ) : (
          <div className="mt-3 overflow-hidden rounded-xl border border-border bg-background">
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

      <section>
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
          Últimos Pix gerados — {periodLabel.toLowerCase()}
        </h2>
        {pedidosPeriodo.length === 0 ? (

          <p className="mt-3 rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            Nenhum Pix gerado ainda. Assim que alguém finalizar o pedido, aparece aqui.
          </p>
        ) : (
          <div className="mt-3 overflow-hidden rounded-xl border border-border bg-background">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-muted/60 text-[11px] uppercase text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Hora</th>
                  <th className="px-3 py-2">Cliente</th>
                  <th className="px-3 py-2">Valor</th>
                  <th className="px-3 py-2">Situação</th>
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
                        {order.status === "pago" ? "Pago" : "Pix gerado"}
                      </span>
                    </td>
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

function Card({ title, value, hint }: { title: string; value: string; hint: string }) {
  return (
    <div className="admin-card p-3">
      <p className="text-[11px] font-semibold uppercase text-muted-foreground">{title}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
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
    <div className="rounded-xl border border-border bg-background p-3">
      <p className="text-[13px] font-bold">{title}</p>
      <p className="text-[11px] text-muted-foreground">{hint}</p>
      <div className="mt-2 space-y-1">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-t border-border/60 pt-1 text-[12px] first:border-0 first:pt-0">
      <span className="truncate text-muted-foreground">{label}</span>
      <span className="shrink-0 font-semibold tabular-nums">{value}</span>
    </div>
  );
}
