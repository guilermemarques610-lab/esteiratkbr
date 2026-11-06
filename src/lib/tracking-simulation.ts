export const SIMULATION_DAY_MS = 24 * 60 * 60 * 1000;
const stages = [
  "Produto encontrado e preparando para o envio",
  "Preparação para retirada — simulação",
  "Em trânsito — simulação",
  "Saiu para entrega — simulação",
  "Entregue — simulação",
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
  }));
}