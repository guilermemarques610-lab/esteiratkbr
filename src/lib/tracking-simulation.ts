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

// America/Sao_Paulo is UTC-3 all year (no DST), so the wall clock is a fixed shift.
const SAO_PAULO_OFFSET_HOURS = 3;
// Cada etapa acontece de manhã, sempre depois das 8h, em horários intercalados.
const MORNING_SLOTS: [number, number][] = [
  [9, 7], [10, 41], [8, 34], [11, 5], [9, 48], [8, 22], [10, 16],
  [8, 53], [9, 29], [11, 24], [8, 41], [10, 2], [9, 15], [8, 58], [11, 38],
];

/** Momento de cada etapa: o dia 1 guarda o horário real da compra; os demais caem numa manhã depois das 8h. */
function stageInstant(paidAt: string, index: number, start: number): number {
  if (index === 0) return start;
  const [hour, minute] = MORNING_SLOTS[(index - 1) % MORNING_SLOTS.length] ?? [8, 0];
  // Desloca para o relógio de Brasília e reconstrói o instante UTC daquela manhã.
  const local = new Date(start - SAO_PAULO_OFFSET_HOURS * 3_600_000);
  return Date.UTC(
    local.getUTCFullYear(),
    local.getUTCMonth(),
    local.getUTCDate() + index,
    hour + SAO_PAULO_OFFSET_HOURS,
    minute,
  );
}

export function trackingSimulation(paidAt: string, city: string | null, now: number) {
  const start = Date.parse(paidAt);
  if (!Number.isFinite(start) || now < start) return [];
  const instants = stages.map((_, index) => stageInstant(paidAt, index, start));
  return stages.map((description, index) => {
    const occurred = instants[index] ?? start;
    const next = instants[index + 1];
    return {
      status: index === 0 ? "preparacao" : "simulation",
      description,
      occurred_at: new Date(occurred).toISOString(),
      city,
      region: null,
      reached: now >= occurred,
      segmentProgress: next === undefined || next === occurred
        ? 0
        : Math.max(0, Math.min(1, (now - occurred) / (next - occurred))),
    };
  });
}

export function visibleTrackingStages<T extends { reached: boolean }>(events: T[]) {
  const reached = events.filter(event => event.reached);
  const current = reached[reached.length - 1];
  return current ? [current] : [];
}

export function simulationDate(timestamp: string) {
  return new Date(timestamp).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "short" });
}
