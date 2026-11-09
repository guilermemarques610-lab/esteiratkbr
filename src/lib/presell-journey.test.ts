import { test } from "node:test";
import assert from "node:assert/strict";
import { presellJourney } from "./presell-journey";
const now = Date.parse("2026-11-06T14:22:00Z");
const session = { session_id: "session-one", visitor_id: "visitor-one", last_seen: "2026-11-06T14:21:00Z" };
const sessions = [session];
const entry = { session_id: "session-one", name: "VerificationView", path: "/verificar", created_at: "2026-11-06T14:00:00Z" };
const event = (name: string, path = "/verificar") => ({ ...entry, name, path, created_at: "2026-11-06T14:01:00Z" });
test("interaction alone never means successful verification", () => {
  const result = presellJourney(sessions,[entry,event("VerificationStarted")],now);
  assert.equal(result.started.size,1); assert.equal(result.completed.size,0); assert.equal(result.abandoned.size,0);
});
test("abandonment starts only after 30 minutes of inactivity", () => {
  const inactive = [{ ...session, last_seen: "2026-11-06T13:52:00Z" }];
  assert.equal(presellJourney(inactive,[entry],now-1).abandoned.size,0);
  assert.equal(presellJourney(inactive,[entry],now).abandoned.size,1);
});
test("unique entrants and validated completion followed by real offer arrival", () => {
  const result = presellJourney(sessions,[entry,entry,event("VerificationStarted"),event("VerificationCompleted"),event("OfferView","/produto")],now);
  assert.equal(result.entered.size,1); assert.equal(result.completed.size,1); assert.equal(result.arrived.size,1); assert.equal(result.abandoned.size,0);
});
test("direct offer entry and an offer opened before success do not advance cohort", () => {
  assert.equal(presellJourney(sessions,[event("OfferView","/produto")],now).arrived.size,0);
  assert.equal(presellJourney(sessions,[entry,{...event("OfferView","/produto"),created_at:entry.created_at},event("VerificationCompleted")],now).arrived.size,0);
});
test("a repeated visitor with an active attempt is not abandoned", () => {
  const rows = [{...session,last_seen:"2026-11-06T13:00:00Z"},{...session,session_id:"session-two"}];
  assert.equal(presellJourney(rows,[entry,{...entry,session_id:"session-two"}],now).abandoned.size,0);
});
test("a wrong coupon counts the visitor once, and a later valid coupon marks them as recovered", () => {
  const root = { ...entry, path: "/" };
  const failedOnly = presellJourney(sessions,[root,event("VerificationStarted","/"),event("VerificationCouponError","/")],now);
  assert.equal(failedOnly.couponErrors.size,1); assert.equal(failedOnly.couponRecovered.size,0); assert.equal(failedOnly.completed.size,0);
  const recovered = presellJourney(sessions,[root,event("VerificationCouponError","/"),event("VerificationCouponError","/"),event("VerificationCompleted","/")],now);
  assert.equal(recovered.couponErrors.size,1); assert.equal(recovered.couponRecovered.size,1);
  assert.equal(presellJourney(sessions,[root,event("VerificationCompleted","/")],now).couponErrors.size,0);
});
test("the site root is the verification gate and its offer page is /loja", () => {
  const root = { ...entry, path: "/" };
  const result = presellJourney(sessions,[root,event("VerificationCompleted","/"),event("OfferView","/loja")],now);
  assert.equal(result.entered.size,1); assert.equal(result.completed.size,1); assert.equal(result.arrived.size,1);
});
test("a visitor entering through /verificacao03 counts as a presell entrant", () => {
  const stock = { ...entry, path: "/verificacao03" };
  const result = presellJourney(sessions,[stock,{...stock,name:"VerificationCompleted",path:"/verificacao03"},event("OfferView","/produto")],now);
  assert.equal(result.entered.size,1); assert.equal(result.completed.size,1); assert.equal(result.arrived.size,1);
});