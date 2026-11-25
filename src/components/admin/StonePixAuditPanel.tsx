import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { RefreshCw, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { stoneAuditPeriods, stoneAuditPeriodSchema, type StoneAuditPeriodInput } from "@/lib/stone-audit-period";
import { getStonePixAuditReport, runStonePixAudit } from "@/lib/stone-pix-audit.functions";
import type { StoneAuditOutcome } from "@/lib/stone-pix-audit";

const outcomeLabels: Record<StoneAuditOutcome, string> = {
  matched_paid: "Pago nos dois",
  matched_unpaid: "Sem divergência",
  paid_missing_locally: "Pago na Stone, pendente aqui",
  paid_missing_stone: "Pago aqui, não concluído na Stone",
  amount_mismatch: "Valor divergente",
  check_failed: "Não foi possível conferir",
};

const statusLabels: Record<string, string> = {
  gerado: "Pendente",
  pago: "Pago",
  expirado: "Expirado",
  CONCLUIDA: "Concluída / paga",
  ATIVA: "Ativa / não paga",
};

function money(cents: number | null) {
  return cents === null ? "—" : (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function date(value: string | null) {
  return value ? new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }) : "Ainda não conferido";
}

export function StonePixAuditPanel() {
  const [filter, setFilter] = useState<StoneAuditPeriodInput>({ period: "hoje" });
  const [customOpen, setCustomOpen] = useState(false);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const custom = stoneAuditPeriodSchema.safeParse({ period: "custom", start, end });
  const periodLabel = filter.period === "custom"
    ? `${filter.start.split("-").reverse().join("/")} a ${filter.end.split("-").reverse().join("/")}`
    : stoneAuditPeriods.find(period => period.value === filter.period)?.label;
  const queryClient = useQueryClient();
  const getReport = useServerFn(getStonePixAuditReport);
  const runAudit = useServerFn(runStonePixAudit);
  const report = useQuery({
    queryKey: ["admin", "stone-pix-audit", filter],
    queryFn: () => getReport({ data: filter }),
    staleTime: 15_000,
  });
  const mutation = useMutation({
    mutationFn: () => runAudit({ data: { limit: 25 } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "stone-pix-audit"] }),
  });
  const data = report.data;

  return (
    <section className="admin-card space-y-5 p-5" aria-labelledby="stone-audit-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="size-4 text-brand" />
            <h2 id="stone-audit-title" className="text-base font-bold">Auditoria independente na Stone</h2>
          </div>
          <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">
            Compara a resposta assinada pela Stone com o pedido salvo. Não confirma, estorna nem altera pagamentos.
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">Rotina automática de hora em hora · última conferência: {date(data?.lastCheckedAt ?? null)}</p>
        </div>
        <Button
          type="button"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-[13px] font-bold text-brand-foreground disabled:opacity-60"
        >
          <RefreshCw className={`size-4 ${mutation.isPending ? "animate-spin" : ""}`} />
          {mutation.isPending ? "Conferindo..." : "Conferir 25 agora"}
        </Button>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2" aria-label="Período dos desvios">
          {stoneAuditPeriods.map(period => (
            <Button key={period.value} size="sm" variant={(period.value === "custom" ? customOpen : !customOpen && filter.period === period.value) ? "default" : "outline"}
              aria-pressed={period.value === "custom" ? customOpen : !customOpen && filter.period === period.value}
              onClick={() => {
                setCustomOpen(period.value === "custom");
                if (period.value !== "custom") setFilter({ period: period.value });
              }}>
              {period.label}
            </Button>
          ))}
        </div>
        {customOpen ? (
          <form className="flex flex-wrap items-end gap-3" onSubmit={event => { event.preventDefault(); if (custom.success) setFilter(custom.data); }}>
            <label className="space-y-1 text-xs">Data inicial
              <input type="date" value={start} max={end || undefined} onChange={event => setStart(event.target.value)} className="block h-9 max-w-full rounded-md border border-input bg-background px-3 text-sm" required />
            </label>
            <label className="space-y-1 text-xs">Data final
              <input type="date" value={end} min={start || undefined} onChange={event => setEnd(event.target.value)} className="block h-9 max-w-full rounded-md border border-input bg-background px-3 text-sm" required />
            </label>
            <Button type="submit" disabled={!custom.success}>Aplicar</Button>
          </form>
        ) : null}
        <p className="text-xs text-muted-foreground">Pedidos feitos: {periodLabel} · horário de Brasília</p>
      </div>

      {report.isLoading ? <p className="text-[13px] text-muted-foreground">Carregando conferências...</p> : null}
      {report.error ? <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-[13px] text-destructive">Não foi possível carregar a auditoria. Nenhum dado foi estimado.</p> : null}
      {mutation.error ? <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-[13px] text-destructive">A conferência não terminou. Tente novamente; os pedidos não foram alterados.</p> : null}
      {mutation.data ? (
        <p className="rounded-lg border border-border bg-muted/40 p-3 text-[13px]">
          Lote concluído: {mutation.data.processed} conferidos, {mutation.data.divergent} divergências e {mutation.data.failed} falhas de consulta.
        </p>
      ) : null}

      {data ? (
        <>
          <div className="space-y-5 rounded-2xl border border-border bg-muted/20 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold">Auditoria de gateways</h3>
                <p className="mt-1 text-[11px] text-muted-foreground">Pedidos feitos: {periodLabel}</p>
              </div>
              <span className="rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-[10px] font-semibold text-success">Dados reais</span>
            </div>

            <div className="grid grid-cols-2 gap-x-5 gap-y-6">
              <div><p className="text-[12px] text-muted-foreground">PIX monitorados</p><p className="mt-1 text-3xl font-bold tracking-tight">{data.audited.toLocaleString("pt-BR")}</p></div>
              <div><p className="text-[12px] text-muted-foreground">Pagos na processadora</p><p className="mt-1 text-3xl font-bold tracking-tight">{data.paidProcessor.toLocaleString("pt-BR")}</p></div>
              <div><p className="text-[12px] text-muted-foreground">Pagos no gateway/loja</p><p className="mt-1 text-3xl font-bold tracking-tight">{data.paidGateway.toLocaleString("pt-BR")}</p></div>
              <div><p className="text-[12px] text-muted-foreground">Vendas divergentes</p><p className={`mt-1 text-3xl font-bold tracking-tight ${data.divergent ? "text-destructive" : "text-success"}`}>{data.divergent.toLocaleString("pt-BR")}</p></div>
            </div>

            <div className="border-t border-border pt-4">
              <p className="text-[12px] text-muted-foreground">Valor pago na processadora e não reconhecido pelo gateway/loja</p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-destructive">{money(data.missingProcessorCents)}</p>
            </div>

            <div className="border-t border-border pt-4">
              <div className="flex items-center justify-between gap-3 text-[12px]">
                <span className="text-muted-foreground">Percentual de divergência entre pagamentos</span>
                <strong>{data.divergencePercent.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</strong>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-success" aria-hidden="true">
                <div className="h-full bg-destructive" style={{ width: `${Math.min(100, Math.max(0, data.divergencePercent))}%` }} />
              </div>
              <div className="mt-3 flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground">
                <span>{data.matchedPaid} pagos coincidem · {data.matchedUnpaid} não pagos coincidem</span>
                <span>{data.failed} {data.failed === 1 ? "falha" : "falhas"} de consulta · não contam como desvio</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold">Últimas divergências</h3>
            {data.divergences.length ? (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[880px] text-left text-[12px]">
                  <thead className="text-muted-foreground"><tr className="border-b border-border"><th className="py-2 pr-3 font-medium">Pedido</th><th className="py-2 pr-3 font-medium">Pedido feito</th><th className="py-2 pr-3 font-medium">Gateway</th><th className="py-2 pr-3 font-medium">Na loja</th><th className="py-2 pr-3 font-medium">Na Stone</th><th className="py-2 pr-3 font-medium">Valores</th><th className="py-2 pr-3 font-medium">Resultado</th><th className="py-2 font-medium">Conferido</th></tr></thead>
                  <tbody>{data.divergences.map(row => (
                    <tr key={row.order_id} className="border-b border-border/60 align-top">
                      <td className="py-3 pr-3 font-mono">{row.order_id.slice(0, 8)}</td>
                      <td className="py-3 pr-3 whitespace-nowrap">{date(row.orderCreatedAt)}</td>
                      <td className="py-3 pr-3 capitalize">{row.provider}</td>
                      <td className="py-3 pr-3">{statusLabels[row.order_status] ?? row.order_status}</td>
                      <td className="py-3 pr-3">{statusLabels[row.stone_status ?? ""] ?? row.stone_status ?? "—"}</td>
                      <td className="py-3 pr-3">Loja {money(row.order_amount_cents)}<br />Stone {money(row.stone_amount_cents)}</td>
                      <td className="py-3 pr-3 font-semibold text-destructive">{outcomeLabels[row.outcome]}</td>
                      <td className="py-3">{date(row.checked_at)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p className="mt-3 rounded-lg border border-dashed border-border p-5 text-center text-[13px] text-muted-foreground">Nenhuma divergência encontrada nas conferências realizadas.</p>}
          </div>
        </>
      ) : null}
    </section>
  );
}
