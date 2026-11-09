import { SESSION_IDLE_MS } from "./analytics-rules";

type Session = { session_id: string; visitor_id: string | null; last_seen: string };
type Event = { session_id: string; name: string; created_at: string; path: string | null };

/** Only observed verification entrants belong to this cohort. */
const VERIFICATION_PATHS = ["/", "/verificar", "/verificacao01", "/verificacao02", "/verificacao03"];
const OFFER_PATHS = ["/", "/loja", "/produto"];
export function presellJourney(sessions: Session[], events: Event[], now: number) {
  const identities = new Map(sessions.map(s => [s.session_id, s.visitor_id ?? s.session_id]));
  const key = (id: string) => identities.get(id) ?? id;
  const entries = events.filter(e => e.name === "VerificationView" && VERIFICATION_PATHS.includes(e.path ?? ""));
  const entered = new Set(entries.map(e => key(e.session_id)));
  const started = new Set<string>();
  const completed = new Set<string>();
  const arrived = new Set<string>();
  /** Visitors who submitted a wrong coupon at least once (submissions, not keystrokes). */
  const couponErrors = new Set<string>();
  for (const entry of entries) {
    const sequence = events.filter(e => e.session_id === entry.session_id && e.created_at >= entry.created_at);
    const interaction = sequence.find(e => e.name === "VerificationStarted");
    const success = sequence.filter(e => ["VerificationCompleted", "VerificationContinue"].includes(e.name) && VERIFICATION_PATHS.includes(e.path ?? "")).sort((a,b) => a.created_at.localeCompare(b.created_at))[0];
    if (sequence.some(e => e.name === "VerificationCouponError" && VERIFICATION_PATHS.includes(e.path ?? ""))) couponErrors.add(key(entry.session_id));
    if (interaction || success) started.add(key(entry.session_id));
    if (!success) continue;
    completed.add(key(entry.session_id));
    if (sequence.some(e => e.name === "OfferView" && OFFER_PATHS.includes(e.path ?? "") && e.created_at >= success.created_at)) arrived.add(key(entry.session_id));
  }
  const abandoned = new Set([...entered].filter(visitor => !completed.has(visitor) && entries.filter(e => key(e.session_id) === visitor).every(e => {
    const session = sessions.find(s => s.session_id === e.session_id);
    return session && now - Date.parse(session.last_seen) >= SESSION_IDLE_MS;
  })));
  const couponRecovered = new Set([...couponErrors].filter(visitor => completed.has(visitor)));
  return { entered, started, completed, abandoned, arrived, couponErrors, couponRecovered };
}