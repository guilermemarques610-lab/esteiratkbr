import municipalities from "@/data/brazilian-municipalities.json";
import type { DemoStop } from "./tracking-demo-map";

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().replace(/\s+/g, " ");

export function findTrackingDestination(city: string | null, region: string | null): DemoStop | null {
  if (!city || !region) return null;
  const match = municipalities.find(row => typeof row[0] === "string" && typeof row[1] === "string" && normalize(row[0]) === normalize(city) && normalize(row[1]) === normalize(region));
  if (!match || typeof match[0] !== "string" || typeof match[1] !== "string" || typeof match[2] !== "number" || typeof match[3] !== "number") return null;
  return { city: match[0], region: match[1], latitude: match[2], longitude: match[3] };
}