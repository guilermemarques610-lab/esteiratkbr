import { SIMULATION_DAY_MS } from "./tracking-simulation";

// Deliberately fictional coordinates: a schematic route, not geographic data.
export const demoStops = [
  { city: "Vinhedo", latitude: -23.01, longitude: -47.02 },
  { city: "Barueri", latitude: -23.48, longitude: -46.91 },
  { city: "Guarulhos", latitude: -23.35, longitude: -46.48 },
  { city: "Taubaté", latitude: -23.04, longitude: -45.57 },
] as const;
export const demoStart = "2026-11-03T06:20:00Z";
const stageStops = [0, 0, 0, 1, 2, 3, 3];

export function demoMapProgress(createdAt: string, now: number) {
  const start = Date.parse(createdAt);
  const elapsed = Number.isFinite(start) ? Math.max(0, Math.min(6, (now - start) / SIMULATION_DAY_MS)) : 0;
  const stage = Math.floor(elapsed);
  const stopIndex = stageStops[stage] ?? 0;
  const nextIndex = stageStops[Math.min(6, stage + 1)] ?? stopIndex;
  const routeProgress = stopIndex + (nextIndex - stopIndex) * (elapsed - stage);
  const from = demoStops[Math.floor(routeProgress)] ?? demoStops[0];
  const to = demoStops[Math.min(3, Math.floor(routeProgress) + 1)] ?? from;
  const fraction = routeProgress - Math.floor(routeProgress);
  return {
    stage, stopIndex, routeProgress,
    city: demoStops[stopIndex]?.city ?? "Vinhedo",
    latitude: from.latitude + (to.latitude - from.latitude) * fraction,
    longitude: from.longitude + (to.longitude - from.longitude) * fraction,
  };
}