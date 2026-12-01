export const trackingEmailProviders = ["trackr", "trackerorders"] as const;
export type TrackingEmailProvider = typeof trackingEmailProviders[number];
export const trackingEmailNames: Record<TrackingEmailProvider, string> = { trackr: "trackr br ( rick)", trackerorders: "tracker orders( bell )" };

/** Payment snapshots decide delivery; changing the active setting never reroutes old orders. */
export function trackingEmailAction(snapshot: unknown, newlyConfirmed: boolean): TrackingEmailProvider | null {
  if (snapshot === "trackerorders") return "trackerorders";
  if (snapshot === "trackr" && newlyConfirmed) return "trackr";
  return null;
}