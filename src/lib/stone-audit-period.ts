import { z } from "zod";
import { analyticsStart, analyticsEnd } from "./analytics-rules";

export const stoneAuditPeriods = [
  { value: "hoje", label: "Hoje" },
  { value: "ontem", label: "Ontem" },
  { value: "7d", label: "7 dias" },
  { value: "30d", label: "30 dias" },
  { value: "custom", label: "Personalizado" },
] as const;

const calendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, "Data inválida.");

export const stoneAuditPeriodSchema = z.discriminatedUnion("period", [
  z.object({ period: z.enum(["hoje", "ontem", "7d", "30d"]) }),
  z.object({ period: z.literal("custom"), start: calendarDate, end: calendarDate }),
]).refine(input => input.period !== "custom" || input.start <= input.end, "A data final deve ser igual ou posterior à inicial.");

export type StoneAuditPeriodInput = z.infer<typeof stoneAuditPeriodSchema>;

export function stoneAuditBounds(input: StoneAuditPeriodInput, now = new Date()) {
  const period = stoneAuditPeriodSchema.parse(input);
  if (period.period !== "custom") {
    return { since: analyticsStart(period.period, now).toISOString(), until: analyticsEnd(period.period, now).toISOString() };
  }
  return {
    since: new Date(`${period.start}T00:00:00-03:00`).toISOString(),
    until: new Date(new Date(`${period.end}T00:00:00-03:00`).getTime() + 86_400_000).toISOString(),
  };
}