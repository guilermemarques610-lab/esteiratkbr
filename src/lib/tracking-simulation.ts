export const SIMULATION_DAY_MS = 24 * 60 * 60 * 1000;
const cycle = [
  "Pedido realizado",
  "Pedido embalado e pronto para retirada",
  "Pedido enviado",
  "Chegou às instalações da transportadora",
  "Em trânsito",
  "Chegou à unidade de distribuição e saiu para entrega",
  "Tentativa de entrega não efetuada. Entrega prevista para o próximo dia útil.",
];
// Dias 1-7, problema no dia 8, reenvio nos dias 9-15 e entrega no dia 16.
const stages = [
  ...cycle,
  "Houve um problema com a carga. Sua mercadoria foi danificada. Já entramos em contato com a loja e seu produto será reenviado.",
  ...cycle,
  "Entrega efetuada para o seu vizinho \"Emerson de Souza Lima\"",
];

export function trackingSimulation(paidAt: string, city: string | null, now: number) {
  const start = Date.parse(paidAt);
  if (!Number.isFinite(start) || now < start) return [];
  return stages.map((description, index) => ({
    status: index === 0 ? "preparacao" : "simulation",
    description,
    occurred_at: new Date(start + index * SIMULATION_DAY_MS).toISOString(),
    city,
    region: null,
    reached: now >= start + index * SIMULATION_DAY_MS,
    segmentProgress: index === stages.length - 1 ? 0 : Math.max(0, Math.min(1, (now - start - index * SIMULATION_DAY_MS) / SIMULATION_DAY_MS)),
  }));
}

export function visibleTrackingStages<T extends { reached: boolean }>(events: T[]) {
  const reached = events.filter(event => event.reached);
  const current = reached[reached.length - 1];
  return current ? [current] : [];
}

export function simulationDate(timestamp: string) {
  return new Date(timestamp).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "short" });
}
