import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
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

const STAGES: { id: string; label: string; hint: string }[] = [
  { id: "produto", label: "Na página do produto", hint: "Olhando o kit" },
  { id: "carrinho", label: "No carrinho", hint: "Já adicionou o produto" },
  { id: "checkout", label: "No checkout", hint: "Preenchendo os dados" },
  { id: "pagamento", label: "Na tela do Pix", hint: "Prontos para pagar" },
];

function hora(value: string) {
  return new Date(value).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function AdminOverview() {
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
      const since = new Date(Date.now() - 70_000).toISOString();
      const { data, error } = await supabase
        .from("presence")
        .select("session_id, stage, path, last_seen")
        .gte("last_seen", since)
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
        .limit(100);
      if (error) throw error;
      return (data ?? []) as OrderRow[];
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
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const hoje = list.filter((o) => new Date(o.created_at) >= startOfDay);
  const pagos = list.filter((o) => o.status === "pago");
  const pagosHoje = hoje.filter((o) => o.status === "pago");
  const faturamento = pagos.reduce((acc, o) => acc + Number(o.amount || 0), 0);
  const conversao = list.length ? Math.round((pagos.length / list.length) * 100) : 0;

  // Agrupa os pedidos pela origem do clique (campanha e anúncio do TikTok).
  const origensMap = new Map<
    string,
    { chave: string; fonte: string; campanha: string; anuncio: string; gerados: number; pagos: number; valorPago: number }
  >();
  for (const order of list) {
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

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card title="Pix gerados (hoje)" value={String(hoje.length)} hint={`${list.length} no total`} />
        <Card title="Pix pagos (hoje)" value={String(pagosHoje.length)} hint={`${pagos.length} no total`} />
        <Card title="Faturamento pago" value={currency(faturamento)} hint="Somente pedidos pagos" />
        <Card title="Conversão" value={`${conversao}%`} hint="Pagos ÷ Pix gerados" />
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
          Últimos Pix gerados
        </h2>
        {list.length === 0 ? (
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
                {list.slice(0, 25).map((order) => (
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
