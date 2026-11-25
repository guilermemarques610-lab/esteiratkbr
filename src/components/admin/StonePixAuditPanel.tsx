import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";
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
  const queryClient = useQueryClient();
  const getReport = useServerFn(getStonePixAuditReport);
  const runAudit = useServerFn(runStonePixAudit);
  const report = useQuery({
    queryKey: ["admin", "stone-pix-audit"],
    queryFn: () => getReport(),
    staleTime: 15_000,
  });
  const mutation = useMutation({
    mutationFn: () => runAudit({ data: { limit: 25 } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "stone-pix-audit"] }),
  });
  const data = report.data;
  const divergent = (data?.paidMissingLocally ?? 0) + (data?.paidMissingStone ?? 0) + (data?.amountMismatch ?? 0);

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
        <button
          type="button"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-[13px] font-bold text-brand-foreground disabled:opacity-60"
        >
          <RefreshCw className={`size-4 ${mutation.isPending ? "animate-spin" : ""}`} />
          {mutation.isPending ? "Conferindo..." : "Conferir 25 agora"}
        </button>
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
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <article className="rounded-xl border border-border bg-muted/30 p-4"><p className="text-[11px] text-muted-foreground">Pix Stone identificados</p><p className="mt-1 text-2xl font-bold">{data.eligible}</p></article>
            <article className="rounded-xl border border-border bg-muted/30 p-4"><p className="text-[11px] text-muted-foreground">Já conferidos</p><p className="mt-1 text-2xl font-bold">{data.audited}</p><p className="text-[11px] text-muted-foreground">{Math.max(0, data.eligible - data.audited)} aguardando</p></article>
            <article className="rounded-xl border border-border bg-muted/30 p-4"><p className="text-[11px] text-muted-foreground">Divergências</p><p className={`mt-1 text-2xl font-bold ${divergent ? "text-destructive" : "text-success"}`}>{divergent}</p></article>
            <article className="rounded-xl border border-border bg-muted/30 p-4"><p className="text-[11px] text-muted-foreground">Falhas de consulta</p><p className="mt-1 text-2xl font-bold">{data.failed}</p></article>
          </div>

          <div className="grid gap-2 text-[12px] sm:grid-cols-3">
            <p className="rounded-lg bg-destructive/10 p-3"><strong>{data.paidMissingLocally}</strong> pagos na Stone e pendentes aqui</p>
            <p className="rounded-lg bg-destructive/10 p-3"><strong>{data.paidMissingStone}</strong> pagos aqui e não concluídos na Stone</p>
            <p className="rounded-lg bg-destructive/10 p-3"><strong>{data.amountMismatch}</strong> com valor diferente</p>
          </div>

          <div className="flex flex-wrap gap-4 border-y border-border py-3 text-[12px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-3.5 text-success" /> {data.matchedPaid} pagos coincidem</span>
            <span>{data.matchedUnpaid} não pagos coincidem</span>
            <span className="inline-flex items-center gap-1.5"><AlertTriangle className="size-3.5" /> Falha de consulta não conta como desvio</span>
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
