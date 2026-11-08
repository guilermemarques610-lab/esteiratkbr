/** Pure email-domain health rules shared by the admin panel and its tests. Browser-safe. */

export type EmailEventCounts = {
  sent: number;
  bounced: number;
  complained: number;
  unsubscribed: number;
  rejected: number;
  suppressed: number;
  rateLimited: number;
};

export type EmailHealthEvent = { timestamp: string; event_type: string };

export const emptyEmailCounts = (): EmailEventCounts => ({
  sent: 0, bounced: 0, complained: 0, unsubscribed: 0, rejected: 0, suppressed: 0, rateLimited: 0,
});

const DAY_MS = 24 * 60 * 60 * 1000;

function addEvent(counts: EmailEventCounts, eventType: string) {
  if (eventType === "sent") counts.sent++;
  else if (eventType === "bounced") counts.bounced++;
  else if (eventType === "complained" || eventType === "complaint") counts.complained++;
  else if (eventType === "unsubscribed") counts.unsubscribed++;
  else if (eventType === "rejected") counts.rejected++;
  else if (eventType === "suppressed") counts.suppressed++;
  else if (eventType === "rate_limited") counts.rateLimited++;
}

export function summarizeEmailEvents(events: EmailHealthEvent[], now = Date.now()) {
  const d7 = emptyEmailCounts();
  const d30 = emptyEmailCounts();
  let lastSentAt: string | null = null;
  for (const event of events) {
    const time = new Date(event.timestamp).getTime();
    if (!Number.isFinite(time)) continue;
    const age = now - time;
    if (age > 30 * DAY_MS) continue;
    addEvent(d30, event.event_type);
    if (age <= 7 * DAY_MS) addEvent(d7, event.event_type);
    if (event.event_type === "sent" && (!lastSentAt || event.timestamp > lastSentAt)) lastSentAt = event.timestamp;
  }
  return { d7, d30, lastSentAt };
}

export type HealthTone = "ok" | "atencao" | "critico" | "sem_dados";

/** Small-volume senders are judged by absolute counts so one bounce in nine sales
 *  never reads as a burned domain; from 50 attempts on, rates take over.
 *  Thresholds follow mailbox-provider guidance: bounces 5%/10%, spam complaints 0.1%/0.3%. */
export function healthVerdict(c: EmailEventCounts): { tone: HealthTone; reasons: string[] } {
  const attempted = c.sent + c.bounced;
  if (attempted === 0) return { tone: "sem_dados", reasons: ["Ainda não há envios suficientes para avaliar o domínio."] };
  const reasons: string[] = [];
  let tone: HealthTone = "ok";
  if (attempted < 50) {
    if (c.complained >= 2 || c.bounced >= 5) tone = "critico";
    else if (c.complained === 1 || c.bounced >= 3) tone = "atencao";
    if (c.bounced >= 3) reasons.push(`${c.bounced} e-mails voltaram nos últimos 30 dias.`);
    if (c.complained >= 1) reasons.push(`${c.complained} pessoa(s) marcaram seu e-mail como spam.`);
  } else {
    const bounceRate = c.bounced / attempted;
    const complaintRate = c.sent > 0 ? c.complained / c.sent : 0;
    if (bounceRate >= 0.1 || complaintRate >= 0.003) tone = "critico";
    else if (bounceRate >= 0.05 || complaintRate >= 0.001) tone = "atencao";
    if (bounceRate >= 0.05) reasons.push(`${(bounceRate * 100).toFixed(1)}% dos e-mails voltaram (o saudável é ficar abaixo de 5%).`);
    if (complaintRate >= 0.001) reasons.push(`${(complaintRate * 100).toFixed(2)}% marcaram como spam (o Gmail pede ficar abaixo de 0,10%).`);
  }
  if (tone === "ok") reasons.push("Sem sinais de bloqueio ou reclamação relevantes nos últimos 30 dias.");
  return { tone, reasons };
}

export function spamRisk(tone: HealthTone): string {
  if (tone === "ok") return "Baixo";
  if (tone === "atencao") return "Médio";
  if (tone === "critico") return "Alto";
  return "Sem dados";
}

export function domainAdvice(tone: HealthTone): { action: "manter" | "investigar" | "considerar_troca"; title: string; detail: string } {
  if (tone === "critico") return {
    action: "considerar_troca",
    title: "Investigar antes de pensar em troca",
    detail: "Os números indicam reputação comprometida. Primeiro corte os envios para endereços que voltam ou reclamam; só considere trocar de domínio se isso persistir. Um domínio novo sempre começa fraco e leva de 2 a 4 semanas para aquecer.",
  };
  if (tone === "atencao") return {
    action: "investigar",
    title: "Manter o domínio e investigar",
    detail: "Não precisa trocar de domínio. Confira os endereços que voltaram no histórico e evite reenviar para eles; reclamações de spam merecem atenção imediata.",
  };
  if (tone === "sem_dados") return {
    action: "manter",
    title: "Manter o domínio",
    detail: "Assim que os envios acontecerem, este painel passa a avaliar a reputação automaticamente.",
  };
  return {
    action: "manter",
    title: "Manter o domínio",
    detail: "A reputação está saudável. Trocar de domínio agora só atrapalharia: um domínio novo leva de 2 a 4 semanas para ganhar confiança dos provedores.",
  };
}

export const HEALTH_TONE_LABEL: Record<HealthTone, string> = {
  ok: "Saudável",
  atencao: "Atenção",
  critico: "Crítico",
  sem_dados: "Sem dados",
};
