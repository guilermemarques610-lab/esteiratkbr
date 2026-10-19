/** A browser identity is scoped to the store's reporting day, not its lifetime. */
export function visitDay(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
}

export function needsNewVisit(id: string | null, savedDay: string | null, now: Date): boolean {
  return !id || savedDay !== visitDay(now);
}