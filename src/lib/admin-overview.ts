// Server-side reduction of the admin overview: raw visits/actions stay on the server, the browser gets only totals.
import { inAnalyticsWindow, trafficSource } from "./analytics-rules";
import { presellJourney } from "./presell-journey";
import { checkoutOutcomes, entryCounts, scrollBands, type PanelVisitor } from "./admin-journey-panels";
import { productSales } from "./admin-product-sales";

export type OrderRow = {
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
export type SessionRow = {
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
export type EventRow = { name: string; session_id: string; created_at: string; path: string | null; order_id: string | null; source: string };

function fonteDaVisita(v: SessionRow): string { return trafficSource(v); }
function localDaVisita(v: SessionRow): string {
  const base = [v.city, v.region].filter(Boolean).join(" - ");
  if (base && v.country) return `${base} (${v.country})`;
  return base || v.country || "Identificando…";
}
const STAGES: { id: string; label: string; hint: string }[] = [
  { id: "produto", label: "Na página do produto", hint: "Olhando o kit" },
  { id: "carrinho", label: "No carrinho", hint: "Já adicionou o produto" },
  { id: "checkout", label: "No checkout", hint: "Preenchendo os dados" },
  { id: "pagamento", label: "Na tela do Pix", hint: "Prontos para pagar" },
];
function tempo(segundos: number) {
  const s = Math.max(0, Math.round(segundos));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}min ${r.toString().padStart(2, "0")}s`;
}

export function computeAdminOverview(input: { visitas: SessionRow[]; acoes: EventRow[]; list: OrderRow[]; since: string; until: string; excluded: number }) {
  const { visitas, acoes, list, since, until } = input;
  const visitorIds = new Map(visitas.map(v => [v.session_id, v.visitor_id ?? v.session_id]));
  const visitorKey = (id: string) => visitorIds.get(id) ?? id;
  const visitorSummaries = [...visitas.reduce((map, v) => {
    const key = v.visitor_id ?? v.session_id; const previous = map.get(key);
    // Entrada = primeira página da primeira visita do dia (as linhas vêm da mais nova para a mais antiga).
    map.set(key, previous ? { ...previous, entry_path: v.created_at < previous.created_at ? v.entry_path : previous.entry_path, created_at: v.created_at < previous.created_at ? v.created_at : previous.created_at, seconds: previous.seconds + v.seconds, max_scroll: Math.max(previous.max_scroll,v.max_scroll), max_stage: previous.stage_rank >= v.stage_rank ? previous.max_stage : v.max_stage, stage_rank: Math.max(previous.stage_rank,v.stage_rank) } : v);
    return map;
  }, new Map<string,SessionRow>()).values()];
  const distinct = (rows: SessionRow[]) => new Set(rows.map(v => v.visitor_id ?? v.session_id)).size;
  const reached = (names: string[]) => new Set(acoes.filter(e => names.includes(e.name)).map(e => visitorKey(e.session_id)));


  // Generation and payment timestamps each respect both ends of the selected period.
  const pedidosPeriodo = list.filter((o) => o.has_pix && ["ready", "legacy"].includes(o.payment_creation_state) && inAnalyticsWindow(o.created_at, since, until));
  const pagosPeriodo = list.filter((o) => o.status === "pago" && o.payment_verified_at && o.paid_at && inAnalyticsWindow(o.paid_at, since, until));
  const pagosCoorte = pedidosPeriodo.filter(o => o.status === "pago" && o.payment_verified_at);
  const faturamentoPeriodo = pagosPeriodo.reduce((acc, o) => acc + Number(o.amount || 0), 0);
  const conversaoPeriodo = pedidosPeriodo.length
    ? Math.round((pagosCoorte.length / pedidosPeriodo.length) * 100)
    : 0;
  const ticketMedio = pagosPeriodo.length ? faturamentoPeriodo / pagosPeriodo.length : 0;
  const vendasPorProduto = productSales(list, since, until);


  // ── Funil de etapas alcançadas por visitante ──────────────────────
  const total = distinct(visitas);
  const sessionsComCarrinho = new Set(acoes.filter(a => a.name === "AddToCart").map(a => a.session_id));
  const chegouCarrinho = reached(["AddToCart"]).size;
  const chegouCheckout = reached(["Etapa:checkout_aberto"]).size;
  const chegouPix = reached(["AddPaymentInfo"]).size;
  const generatedVisitors = new Set(pedidosPeriodo.filter(o => o.session_id && visitorIds.has(o.session_id)).map(o => visitorKey(o.session_id ?? "")));
  const paidVisitors = new Set(pagosCoorte.filter(o => o.session_id && visitorIds.has(o.session_id)).map(o => visitorKey(o.session_id ?? "")));
  const presell = presellJourney(visitas, acoes, Date.parse(until));
  const cohortCount = (values: Set<string>) => [...values].filter(id => presell.arrived.has(id)).length;
  const base = presell.entered.size;
  const funil = [
    { label: "Entraram na pré-sell", value: base, base, branch: false },
    { label: "Interagiram com a verificação", value: presell.started.size, base, branch: false },
    { label: "Erraram o cupom", value: presell.couponErrors.size, base, branch: true, note: `${presell.couponRecovered.size} acertaram depois · ${presell.couponErrors.size - presell.couponRecovered.size} ainda não acertaram` },
    { label: "Concluíram a pré-sell", value: presell.completed.size, base, branch: false },
    { label: "Não concluíram a pré-sell", value: presell.abandoned.size, base, branch: true },
    { label: "Chegaram à oferta", value: presell.arrived.size, base, branch: false },
    { label: "Foram ao carrinho", value: cohortCount(reached(["AddToCart"])), base, branch: false },
    { label: "Chegaram ao checkout", value: cohortCount(reached(["Etapa:checkout_aberto"])), base, branch: false },
    { label: "Geraram Pix", value: cohortCount(generatedVisitors), base, branch: false },
    { label: "Realizaram o pagamento", value: cohortCount(paidVisitors), base, branch: false },
  ];

  // Onde cada visitante parou (última etapa vista)
  // Quem nunca abriu a oferta/produto ficou na verificação, mesmo com a etapa inicial "produto".
  const viramOferta = reached(["OfferView", "ViewContent", "AddToCart"]);
  const naoPagos = visitorSummaries.filter((v) => !paidVisitors.has(v.visitor_id ?? v.session_id));
  const abandono = [
    {
      label: "Na verificação",
      value: distinct(naoPagos.filter((v) => v.max_stage === "produto" && !viramOferta.has(v.visitor_id ?? v.session_id))),
    },
    ...STAGES.map((s) => ({
      label: s.label,
      value: distinct(naoPagos.filter((v) => v.max_stage === s.id && (s.id !== "produto" || viramOferta.has(v.visitor_id ?? v.session_id)))),
    })),
  ];

  // Rolagem e tempo
  const comTempo = visitorSummaries.filter((v) => v.seconds > 0);
  const tempoMedio = comTempo.length
    ? comTempo.reduce((a, v) => a + v.seconds, 0) / comTempo.length
    : 0;
  // A pré-sell cabe na tela e não mede rolagem: a média é só de quem abriu a página do produto.
  const comRolagem = visitorSummaries.filter((v) => viramOferta.has(v.visitor_id ?? v.session_id));
  const rolagemMedia = comRolagem.length ? comRolagem.reduce((a, v) => a + v.max_scroll, 0) / comRolagem.length : 0;
  const panelVisitors: PanelVisitor[] = visitorSummaries.map((v) => ({
    key: v.visitor_id ?? v.session_id, stage_rank: v.stage_rank, max_scroll: v.max_scroll, seconds: v.seconds, entry_path: v.entry_path,
  }));
  const panelByKey = new Map(visitorSummaries.map((v) => [v.visitor_id ?? v.session_id, v]));
  const rolagem = scrollBands(panelVisitors, viramOferta);
  const faixas = rolagem.bands;
  const sessionsComIntencao = new Set(
    acoes
      .filter((a) => ["AddToCart", "InitiateCheckout", "PlaceAnOrder"].includes(a.name))
      .map((a) => a.session_id),
  );
  const rejeicao = visitorSummaries.filter(
    (v) => v.seconds < 10 && v.max_scroll < 25 && !sessionsComIntencao.has(v.session_id),
  ).length;

  // ── Diagnóstico do checkout: quem chegou lá e por onde travou ──────
  // Por pessoa (não por aba) e com o Pix real gravado, igual ao "Geraram Pix" do caminho até a compra.
  const resultadoCheckout = checkoutOutcomes(
    panelVisitors,
    reached(["Etapa:checkout_aberto"]),
    reached(["AddPaymentInfo"]),
    generatedVisitors,
  );
  const noCheckout = resultadoCheckout.reached;
  const mediaSeg = (arr: PanelVisitor[]) =>
    arr.length ? arr.reduce((a, v) => a + (panelByKey.get(v.key)?.seconds ?? 0), 0) / arr.length : 0;
  const checkoutDiag = [
    {
      label: "Preencheram e geraram o Pix",
      value: resultadoCheckout.generated.length,
      hint: `tempo médio na loja ${tempo(mediaSeg(resultadoCheckout.generated))}`,
    },
    {
      label: "Clicaram em pagar mas o Pix falhou",
      value: resultadoCheckout.failed.length,
      hint: `tempo médio na loja ${tempo(mediaSeg(resultadoCheckout.failed))}`,
    },
    {
      label: "Desistiram no formulário de endereço",
      value: resultadoCheckout.quit.length,
      hint: `tempo médio na loja ${tempo(mediaSeg(resultadoCheckout.quit))}`,
    },
  ];



  // Por onde entraram
  const entradas = entryCounts(panelVisitors).slice(0, 8);

  // De onde vieram (campanha / anúncio / referência)
  const origemMap = new Map<
    string,
    { chave: string; campanha: string; fonte: string; visitas: number; checkout: number; pix: number }
  >();
  for (const v of visitorSummaries) {
    const temTtclid = Boolean(v.ttclid);
    const fonte = fonteDaVisita(v);
    const campanha = v.utm_campaign || (temTtclid ? "TikTok (sem nome)" : "Sem campanha");
    const chave = `${fonte}|${campanha}`;
    const atual = origemMap.get(chave) ?? { chave, campanha, fonte, visitas: 0, checkout: 0, pix: 0 };
    atual.visitas += 1;
    if (v.stage_rank >= 3) atual.checkout += 1;
    if (generatedVisitors.has(v.visitor_id ?? v.session_id)) atual.pix += 1;
    origemMap.set(chave, atual);
  }
  const origensVisita = [...origemMap.values()].sort((a, b) => b.visitas - a.visitas).slice(0, 10);

  // ── Origem do tráfego: fonte, localização, dispositivo e bots ─────
  const fonteMap = new Map<
    string,
    { fonte: string; visitas: number; bots: number; checkout: number; pix: number }
  >();
  for (const v of visitorSummaries) {
    const fonte = fonteDaVisita(v);
    const atual = fonteMap.get(fonte) ?? { fonte, visitas: 0, bots: 0, checkout: 0, pix: 0 };
    atual.visitas += 1;
    if (v.is_bot) atual.bots += 1;
    if (v.stage_rank >= 3) atual.checkout += 1;
    if (generatedVisitors.has(v.visitor_id ?? v.session_id)) atual.pix += 1;
    fonteMap.set(fonte, atual);
  }
  const fontes = [...fonteMap.values()].sort((a, b) => b.visitas - a.visitas);
  const maxFonte = fontes[0]?.visitas ?? 1;
  const totalBots = input.excluded;

  // Locais (cidade - UF / país), agregados
  const localMap = new Map<string, number>();
  for (const v of visitorSummaries) {
    const local = localDaVisita(v);
    localMap.set(local, (localMap.get(local) ?? 0) + 1);
  }
  const locais = [...localMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const maxLocal = locais[0]?.[1] ?? 1;

  // Aparelhos
  const deviceMap = new Map<string, number>();
  for (const v of visitorSummaries) {
    const key = v.device && v.device.trim() ? v.device : "Não identificado";
    deviceMap.set(key, (deviceMap.get(key) ?? 0) + 1);
  }
  const devices = [...deviceMap.entries()].sort((a, b) => b[1] - a[1]);

  // Ações registradas (visitantes distintos por ação)
  const acaoMap = new Map<string, Set<string>>();
  for (const e of acoes) {
    const set = acaoMap.get(e.name) ?? new Set<string>();
    set.add(visitorKey(e.session_id));
    acaoMap.set(e.name, set);
  }
  const ACAO_LABEL: Record<string, string> = {
    VerificationView: "Abriram a verificação",
    VerificationContinue: "Avançaram na verificação",
    VerificationStarted: "Começaram a verificação",
    VerificationCompleted: "Concluíram a verificação",
    VerificationCouponError: "Erraram o cupom",
    OfferView: "Entraram na oferta",
    ViewContent: "Viram o produto",
    ClickButton: "Clicaram para comprar",
    FormStarted: "Começaram a preencher",
    CheckoutContinue: "Clicaram em continuar",
    PixRequested: "Solicitaram Pix",
    PaymentRejected: "Pagamento recusado",
    PaymentExpired: "Pagamento expirado",
    PaymentCancelled: "Pagamento cancelado",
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
    ["Campo:email", "Escreveram o e-mail"],
    ["Campo:cpf", "Escreveram o CPF/CNPJ"],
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
  const CAMPO_LABEL: Record<string, string> = {
    nome: "Nome completo",
    telefone: "Telefone",
    email: "E-mail",
    cep: "CEP",
    estado: "Estado (UF)",
    cidade: "Cidade",
    bairro: "Bairro",
    endereco: "Endereço (rua)",
    numero: "Número da casa",
    complemento: "Complemento",
    cpf: "CPF/CNPJ",
  };
  const errosCampo = [...acaoMap.entries()]
    .filter(([name]) => name.startsWith("ErroCampo:"))
    .map(([name, set]) => {
      const id = name.replace("ErroCampo:", "");
      return { campo: CAMPO_LABEL[id] ?? id, value: set.size };
    })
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
    const fonte = trafficSource({ utm_source: texto(c["utm_source"]), ttclid: texto(c["ttclid"]), attribution: { utm_medium: texto(c["utm_medium"]) } });
    const campanha = texto(c["utm_campaign"]) || (temTtclid ? "TikTok (sem nome de campanha)" : "Sem campanha");
    const anuncio = texto(c["utm_content"]) || texto(c["src"]) || (temTtclid ? "identificado pelo ttclid" : "—");
    const chave = `${fonte}|${campanha}|${anuncio}`;
    const atual =
      origensMap.get(chave) ?? { chave, fonte, campanha, anuncio, gerados: 0, pagos: 0, valorPago: 0 };
    atual.gerados += 1;
    if (order.status === "pago" && order.payment_verified_at) {
      atual.pagos += 1;
      atual.valorPago += Number(order.amount || 0);
    }
    origensMap.set(chave, atual);
  }
  const origens = [...origensMap.values()].sort((a, b) => b.gerados - a.gerados);


  return {
    sessionsCount: visitas.length, pedidosCount: pedidosPeriodo.length, pedidosRecentes: pedidosPeriodo.slice(0, 25), pagosCount: pagosPeriodo.length,
    faturamentoPeriodo, conversaoPeriodo, ticketMedio, vendasPorProduto, total, chegouCheckout, paidVisitorsCount: paidVisitors.size,
    presellCompleted: presell.completed.size, presellStarted: presell.started.size, presellAbandoned: presell.abandoned.size, base, funil, abandono,
    tempoMedio, rolagemMedia, rolagemBase: rolagem.base, faixas, rejeicao, noCheckoutCount: noCheckout.length, checkoutDiag, entradas, origensVisita,
    fontes, maxFonte, totalBots, locais, maxLocal, devices, acoesLista, passosLista, errosCampo, origens,
    verificationViews: acaoMap.get("VerificationView")?.size ?? 0, viewContent: acaoMap.get("ViewContent")?.size ?? 0,
    verificationCompleted: reached(["VerificationCompleted", "VerificationContinue"]).size,
  };
}
export type AdminOverview = ReturnType<typeof computeAdminOverview>;
