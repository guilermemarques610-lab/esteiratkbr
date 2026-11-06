import { SIMULATION_DAY_MS } from "./tracking-simulation";

export type DemoStop = { city: string; region: string; latitude: number; longitude: number };
export const demoOrigin: DemoStop = { city: "Guarulhos", region: "SP", latitude: -23.4538, longitude: -46.5333 };
export const demoDestination: DemoStop = { city: "Campinas", region: "SP", latitude: -22.9053, longitude: -47.0659 };
export const demoStart = "2026-11-03T06:20:00Z";
export const DEMO_ROUTE_DAYS = 7;

// Municipality-center coordinates anchor an illustrative route, never a road/GPS location.
export function demoRoadRoute(destination: DemoStop): DemoStop[] {
  const dx = destination.longitude - demoOrigin.longitude;
  const dy = destination.latitude - demoOrigin.latitude;
  const distance = Math.max(0.2, Math.hypot(dx, dy));
  return Array.from({ length: 29 }, (_, index) => {
    const fraction = index / 28;
    const bend = Math.sin(fraction * Math.PI) * (0.16 + 0.1 * Math.sin(fraction * Math.PI * 6)) * distance;
    return { city: index === 28 ? destination.city : demoOrigin.city, region: index === 28 ? destination.region : demoOrigin.region,
      latitude: index === 28 ? destination.latitude : demoOrigin.latitude + dy * fraction + (dx / distance || 1) * bend,
      longitude: index === 28 ? destination.longitude : demoOrigin.longitude + dx * fraction - dy / distance * bend };
  });
}

function routePosition(points: DemoStop[], fraction: number) {
  const lengths = points.slice(1).map((point, i) => Math.hypot(point.latitude - (points[i]?.latitude ?? 0), point.longitude - (points[i]?.longitude ?? 0)));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let remaining = Math.max(0, Math.min(1, fraction)) * total;
  for (let index = 0; index < lengths.length; index++) {
    const length = lengths[index] ?? 0;
    const from = points[index] ?? demoOrigin;
    const to = points[index + 1] ?? from;
    if (remaining <= length || index === lengths.length - 1) {
      const ratio = length ? remaining / length : 0;
      return { latitude: from.latitude + (to.latitude - from.latitude) * ratio, longitude: from.longitude + (to.longitude - from.longitude) * ratio, roadIndex: index };
    }
    remaining -= length;
  }
  return { ...demoOrigin, roadIndex: 0 };
}

export function demoRoute(destination: DemoStop, road: DemoStop[] = demoRoadRoute(destination)): DemoStop[] {
  return Array.from({ length: 8 }, (_, index) => ({ ...demoOrigin, ...routePosition(road, index / 7), ...(index === 7 ? destination : {}) }));
}

export function demoMapProgress(createdAt: string, now: number, destination: DemoStop = demoDestination, road: DemoStop[] = demoRoadRoute(destination)) {
  const start = Date.parse(createdAt);
  const elapsed = Number.isFinite(start) && Number.isFinite(now) ? Math.max(0, Math.min(DEMO_ROUTE_DAYS, (now - start) / SIMULATION_DAY_MS)) : 0;
  const stage = Math.floor(elapsed);
  const stops = demoRoute(destination, road);
  const position = elapsed === 7 ? { ...destination, roadIndex: Math.max(0, road.length - 2) } : routePosition(road, elapsed / 7);
  const completed = elapsed === DEMO_ROUTE_DAYS;
  const origin = stops[0] ?? demoOrigin;
  return {
    ...position,
    stage, stopIndex: stage, routeProgress: elapsed, completed,
    city: completed ? `${destination.city} - ${destination.region}` : stage === 0 ? `${origin.city} - ${origin.region}` : `Em percurso até ${destination.city} - ${destination.region}`,
  };
}