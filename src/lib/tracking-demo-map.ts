import { SIMULATION_DAY_MS } from "./tracking-simulation";

export type DemoStop = { city: string; region: string; latitude: number; longitude: number };
export const demoOrigin: DemoStop = { city: "Guarulhos", region: "SP", latitude: -23.4538, longitude: -46.5333 };
export const demoDestination: DemoStop = { city: "Taubaté", region: "SP", latitude: -23.0104, longitude: -45.5593 };
export const demoStart = "2026-11-03T06:20:00Z";
export const DEMO_ROUTE_DAYS = 7;

// Municipality-center coordinates anchor an illustrative route, never a road/GPS location.
export function demoRoute(destination: DemoStop): DemoStop[] {
  const origin = destination.city === demoOrigin.city && destination.region === demoOrigin.region
    ? { city: "São Paulo", region: "SP", latitude: -23.5329, longitude: -46.6395 } : demoOrigin;
  return Array.from({ length: 8 }, (_, index) => {
    const fraction = index / DEMO_ROUTE_DAYS;
    const curve = Math.sin(fraction * Math.PI) * 0.08;
    return { city: index === 7 ? destination.city : origin.city, region: index === 7 ? destination.region : origin.region,
      latitude: origin.latitude + (destination.latitude - origin.latitude) * fraction + curve,
      longitude: origin.longitude + (destination.longitude - origin.longitude) * fraction - curve };
  });
}

export function demoMapProgress(createdAt: string, now: number, destination: DemoStop = demoDestination) {
  const start = Date.parse(createdAt);
  const elapsed = Number.isFinite(start) && Number.isFinite(now) ? Math.max(0, Math.min(DEMO_ROUTE_DAYS, (now - start) / SIMULATION_DAY_MS)) : 0;
  const stage = Math.floor(elapsed);
  const stops = demoRoute(destination);
  const from = stops[stage] ?? demoOrigin;
  const to = stops[Math.min(DEMO_ROUTE_DAYS, stage + 1)] ?? from;
  const fraction = elapsed - stage;
  const completed = elapsed === DEMO_ROUTE_DAYS;
  const origin = stops[0] ?? demoOrigin;
  return {
    stage, stopIndex: stage, routeProgress: elapsed, completed,
    city: completed ? `${destination.city} - ${destination.region}` : stage === 0 ? `${origin.city} - ${origin.region}` : `Em percurso até ${destination.city} - ${destination.region}`,
    latitude: from.latitude + (to.latitude - from.latitude) * fraction,
    longitude: from.longitude + (to.longitude - from.longitude) * fraction,
  };
}