import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Globe, RotateCcw, ShieldCheck } from "lucide-react";
import { getEmailDomainHealth } from "@/lib/email-health.functions";
import { domainAdvice, HEALTH_TONE_LABEL, healthVerdict, spamRisk, type EmailEventCounts, type HealthTone } from "@/lib/email-domain-health";
import { Button } from "@/components/ui/button";

const SP_DATE = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const fmtDate = (iso: string | null) => (iso ? SP_DATE.format(new Date(iso)) : "—");

const TONE_TEXT: Record<HealthTone, string> = {
  ok: "text-success",
  atencao: "text-brand",
  critico: "text-destructive",
  sem_dados: "text-muted-foreground",
};
const TONE_BG: Record<HealthTone, string> = {
  ok: "bg-success/15",
  atencao: "bg-brand/10",
  critico: "bg-destructive/10",
  sem_dados: "bg-muted",
};

export type FailedSend = { orderId: string; nome: string; recipient: string };

export function EmailDomainPanel({ failedSends, resendingOrderId, onResend, onOpenHistory }: {
  failedSends: FailedSend[];
  resendingOrderId: string | null;
  onResend: (orderId: string) => void;
  onOpenHistory: () => void;
}) {
  const getHealth = useServerFn(getEmailDomainHealth);
  const health = useQuery({
    queryKey: ["admin", "email-domain-health"],
    queryFn: () => getHealth(),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const data = health.data;
  const verdict = data ? healthVerdict(data.d30) : null;
  const tone: HealthTone = verdict?.tone ?? "sem_dados";
  const advice = domainAdvice(tone);

  return (
    <section className="space-y-4">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold"><Globe className="size-4 text-brand" />Domínio de envio</h2>

      {health.isLoading && <p className="rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">Carregando a saúde do domínio…</p>}
      {health.error && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-[13px]">
          Não foi possível ler os eventos de envio agora. {(health.error as Error).message}
        </p>
      )}

      {data && verdict && (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <article className="admin-card space-y-2 p-5">
              <p className="text-[11px] font-bold uppercase text-muted-foreground">Remetente</p>
              <p className="text-[15px] font-bold">{data.senderDomain}</p>
              <p className="text-[12px] text-muted-foreground">Sai como {data.fromAddress}</p>
              <p className="text-[12px]">
                {data.lastSentAt
                  ? <span className="font-semibold text-success">Envio funcionando</span>
                  : <span className="text-muted-foreground">Nenhum envio aceito nos últimos 30 dias</span>}
              </p>
              <p className="text-[11px] text-muted-foreground">Último envio aceito: {fmtDate(data.lastSentAt)}</p>
              <p className="border-t border-border pt-2 text-[11px] text-muted-foreground">
                Verificação de DNS e assinaturas de segurança: menu <strong>Mais → E-mails</strong>. Elas são gerenciadas automaticamente, sem configuração manual.
              </p>
            </article>

            <article className="admin-card space-y-2 p-5" data-domain-health={tone}>
              <p className="text-[11px] font-bold uppercase text-muted-foreground">Saúde do domínio (30 dias)</p>
              <p className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-bold ${TONE_BG[tone]} ${TONE_TEXT[tone]}`}>
                <ShieldCheck className="size-4" />{HEALTH_TONE_LABEL[tone]}
              </p>
              {verdict.reasons.map((reason) => <p key={reason} className="text-[12px] text-muted-foreground">{reason}</p>)}
              <p className="border-t border-border pt-2 text-[12px]">
                Risco de cair no spam: <strong className={TONE_TEXT[tone]}>{spamRisk(tone)}</strong>
              </p>
              <p className="text-[11px] text-muted-foreground">
                Estimativa por sinais reais (e-mails que voltam e reclamações). Nenhum painel consegue ver diretamente a caixa de spam do cliente.
              </p>
            </article>

            <article className="admin-card space-y-2 p-5">
              <p className="text-[11px] font-bold uppercase text-muted-foreground">Preciso trocar de domínio?</p>
              <p className="text-[13px] font-bold">{advice.title}</p>
              <p className="text-[12px] text-muted-foreground">{advice.detail}</p>
            </article>
          </div>

          <div className="admin-card overflow-x-auto p-5">
            <p className="mb-3 text-[11px] font-bold uppercase text-muted-foreground">O que aconteceu com os envios</p>
            <table className="w-full min-w-[560px] text-left text-[12px]">
              <thead className="text-[11px] text-muted-foreground">
                <tr><th className="py-1.5">Evento</th><th className="py-1.5">Últimos 7 dias</th><th className="py-1.5">Últimos 30 dias</th></tr>
              </thead>
              <tbody>
                <MetricRow label="E-mails enviados" d7={data.d7.sent} d30={data.d30.sent} />
                <MetricRow label="Voltaram (endereço inválido ou recusado)" d7={data.d7.bounced} d30={data.d30.bounced} warn={data.d30.bounced > 0} />
                <MetricRow label="Marcaram como spam" d7={data.d7.complained} d30={data.d30.complained} warn={data.d30.complained > 0} />
                <MetricRow label="Se descadastraram" d7={data.d7.unsubscribed} d30={data.d30.unsubscribed} />
                <MetricRow label="Recusados antes do envio" d7={data.d7.rejected} d30={data.d30.rejected} warn={data.d30.rejected > 0} />
                <MetricRow label="Bloqueados por segurança" d7={data.d7.suppressed} d30={data.d30.suppressed} />
                <MetricRow label="Limite de envio por hora atingido" d7={data.d7.rateLimited} d30={data.d30.rateLimited} warn={data.d7.rateLimited > 0} />
              </tbody>
            </table>
            {data.truncated && <p className="mt-2 text-[11px] text-muted-foreground">Histórico muito grande: mostrando os 2.500 eventos mais recentes.</p>}
          </div>
        </>
      )}

      {(failedSends.length > 0 || (data?.d7.rateLimited ?? 0) > 0) && (
        <article className="admin-card space-y-3 border-brand/40 p-5">
          <p className="flex items-center gap-2 text-[13px] font-bold"><AlertTriangle className="size-4 text-brand" />Precisa da sua ação</p>
          {(data?.d7.rateLimited ?? 0) > 0 && (
            <p className="text-[12px] text-muted-foreground">O limite de envios por hora foi atingido nos últimos dias. Os envios voltam sozinhos na hora seguinte — evite reenvios em massa.</p>
          )}
          {failedSends.slice(0, 5).map((send) => (
            <div key={send.orderId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3">
              <div>
                <p className="text-[12px] font-semibold">{send.nome || send.recipient}</p>
                <p className="text-[11px] text-muted-foreground">O e-mail de confirmação falhou. {send.recipient}</p>
              </div>
              <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 text-[11px]"
                disabled={resendingOrderId !== null}
                aria-label={`Reenviar e-mail do alerta para ${send.nome || send.recipient}`}
                onClick={() => onResend(send.orderId)}>
                <RotateCcw className="size-3.5" />{resendingOrderId === send.orderId ? "Reenviando…" : "Reenviar"}
              </Button>
            </div>
          ))}
          {failedSends.length > 0 && (
            <button type="button" onClick={onOpenHistory} className="text-[12px] font-bold text-brand underline">Ver todos no histórico</button>
          )}
        </article>
      )}
    </section>
  );
}

function MetricRow({ label, d7, d30, warn }: { label: string; d7: number; d30: number; warn?: boolean }) {
  return (
    <tr className="border-t border-border">
      <td className={`py-2 ${warn ? "font-semibold" : ""}`}>{label}</td>
      <td className="py-2 tabular-nums">{d7}</td>
      <td className="py-2 tabular-nums">{d30}</td>
    </tr>
  );
}
