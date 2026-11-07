import { it } from "node:test";
import assert from "node:assert/strict";
import { emailEngagement, type EmailSendRow } from "./order-email-engagement";

const base: EmailSendRow = { status: "enviado", tracking_enabled: true, open_count: 0, first_opened_at: null, last_opened_at: null, click_count: 0, first_clicked_at: null };

it("a sent email nobody opened shows as not seen", () => {
  assert.equal(emailEngagement(base).kind, "nao_viu");
});
it("opening the email marks it as seen with the open count", () => {
  const e = emailEngagement({ ...base, open_count: 3, first_opened_at: "2026-11-07T14:00:00Z", last_opened_at: "2026-11-07T15:00:00Z" });
  assert.deepEqual(e, { kind: "viu", opens: 3, clicked: false, lastAt: "2026-11-07T15:00:00Z" });
});
it("tapping the button counts as seen even when images were blocked", () => {
  const e = emailEngagement({ ...base, click_count: 1, first_clicked_at: "2026-11-07T14:00:00Z" });
  assert.equal(e.kind, "viu");
  assert.equal(e.kind === "viu" && e.clicked, true);
});
it("emails sent before counting started never claim not seen", () => {
  assert.equal(emailEngagement({ ...base, tracking_enabled: false }).kind, "sem_dados");
});
it("bounced, blocked or failed emails have no opening state", () => {
  for (const status of ["voltou", "bloqueado", "erro", "enviando"]) {
    assert.equal(emailEngagement({ ...base, status, open_count: 2 }).kind, "nao_enviado");
  }
});
