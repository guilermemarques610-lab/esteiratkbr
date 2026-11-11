import { it } from "node:test";
import assert from "node:assert/strict";
import { selectOrderEmailModel, orderEmailProps, ownTestRecipient, type OrderEmailModel } from "./order-email-model";
import { emailTrackingAccessMatches, emailTrackingToken } from "./email-tracking-access.server";
import { resendPaidOrderEmail, sendPaidOrderEmail, sendPanelEmailTest } from "./order-email.server";

const model: OrderEmailModel = { id: "model", name: "Novo modelo", enabled: true, is_default: false, product_id: null, delay_hours: 0,
  subject: "Pedido {{pedido}}", body: "{{nome}} comprou {{itens}} por {{valor}}, código {{rastreio}}", title: "Confirmado", highlight: "Olá {{nome}}",
  button_text: "Acompanhar meu pedido", button_url: "https://example.invalid/wrong", accent_color: "#f26522", signature: "Atendimento", alt_link_text: "", sender_name: "Lar Achadinhos", reply_to: null };

it("sends only an enabled immediate model matching this purchase", () => {
  assert.equal(selectOrderEmailModel([{ ...model, enabled: false }], []), null);
  assert.equal(selectOrderEmailModel([{ ...model, delay_hours: 24 }], []), null);
  assert.equal(selectOrderEmailModel([{ ...model, product_id: "another" }], ["front"]), null);
  assert.equal(selectOrderEmailModel([model], ["front"]), model);
});
it("keeps the customer's private /rastreio link instead of the saved generic link", () => {
  const link = "https://example.invalid/rastreio#pedido=test&acesso=" + "a".repeat(64);
  assert.equal(orderEmailProps(model, { link_rastreio: link }).trackingUrl, link);
  assert.equal(orderEmailProps(model, {}, true).trackingUrl, "");
});
it("email access belongs to one order and revoking its hash revokes email access", async () => {
  const hash = "a".repeat(64), secret = "synthetic-test-secret";
  const token = await emailTrackingToken("order-one", hash, secret);
  assert.equal(await emailTrackingAccessMatches(token, "order-one", hash, secret), true);
  assert.equal(await emailTrackingAccessMatches(token, "order-two", hash, secret), false);
  assert.equal(await emailTrackingAccessMatches(token, "order-one", null, secret), false);
  assert.equal(await emailTrackingAccessMatches(token, "order-one", "b".repeat(64), secret), false);
});
it("manual tests are restricted to the signed-in account email", () => {
  assert.equal(ownTestRecipient("Admin@Example.invalid", " admin@example.invalid "), "admin@example.invalid");
  assert.throws(() => ownTestRecipient("admin@example.invalid", "buyer@example.invalid"), /sua conta conectada/);
  assert.throws(() => ownTestRecipient(null, "admin@example.invalid"), /sua conta conectada/);
});
it("admin test uses only the authorized recipient and public /rastreio without buyer access", async () => {
  const admin = { from: () => {
    const chain = {
      select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: model, error: null }),
      insert: () => chain, single: async () => ({ data: { id: "test-log", open_token: "c".repeat(64) }, error: null }),
      update: () => chain, in: () => chain, then: (resolve: (value: unknown) => void) => resolve({ error: null }),
    };
    return chain;
  } } as unknown as Parameters<typeof sendPanelEmailTest>[0];
  let sends = 0;
  await sendPanelEmailTest(admin, "model", "test-event", "admin@example.invalid", async (template, to, options) => {
    sends++;
    assert.equal(template, "panel-order-confirmation");
    assert.equal(to, "admin@example.invalid");
    const url = new URL(String(options?.templateData?.["trackingUrl"]));
    assert.equal(url.protocol, "https:");
    assert.equal(url.pathname, "/rastreio");
    assert.equal(url.hash, "");
    assert.match(String(options?.templateData?.["openPixelUrl"]), /\/api\/public\/email\/open\/[a-f0-9]{64}$/);
    assert.equal(options?.senderName, null);
    assert.equal(options?.templateData?.["test"], true);
    return { sent: true };
  });
  assert.equal(sends, 1);
});
function fakeAdmin(status: string, verified: string | null, emailStatus: string | null = null) {
  const order = { id: "11111111-1111-4111-8111-111111111111", status, payment_verified_at: verified,
    tracking_access_hash: "a".repeat(64), customer: { nome: "Teste", email: "test@example.invalid" }, email: "test@example.invalid", amount: 79.9,
    items: [{ id: "front", title: "Esteira", quantity: 1 }], tracking_code: "LA123456789BR" };
  const admin = { from: (table: string) => {
    const chain = { select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: table === "order_email_sends" ? (emailStatus ? { status: emailStatus } : null) : order, error: null }), order: async () => ({ data: [model], error: null }) };
    assert.ok(["pix_orders", "email_templates", "order_email_sends"].includes(table));
    return chain;
  } };
  return admin as unknown as Parameters<typeof sendPaidOrderEmail>[0];
}
it("pending or manually marked unverified payments never send email", async () => {
  let sends = 0;
  const sender = async () => { sends++; return { sent: true as const }; };
  await sendPaidOrderEmail(fakeAdmin("gerado", null), "order", sender);
  await sendPaidOrderEmail(fakeAdmin("pago", null), "order", sender);
  assert.equal(sends, 0);
});
it("verified payment sends to that buyer with the same idempotency key on retry", async () => {
  const previous = process.env["LOVABLE_API_KEY"];
  process.env["LOVABLE_API_KEY"] = "synthetic-test-secret";
  try {
    const calls: { to: string; key: string | undefined; props: Record<string, any> | undefined }[] = [];
    const sender: Parameters<typeof sendPaidOrderEmail>[2] = async (_template, to, options) => {
      calls.push({ to, key: options?.idempotencyKey, props: options?.templateData });
      return { sent: true };
    };
    const admin = fakeAdmin("pago", "2026-11-06T13:17:00Z");
    await sendPaidOrderEmail(admin, "order", sender);
    await sendPaidOrderEmail(admin, "order", sender);
    assert.equal(calls.length, 2);
    assert.equal(calls[0]?.to, "test@example.invalid");
    assert.equal(calls[0]?.key, "paid-order-confirmation-11111111-1111-4111-8111-111111111111");
    assert.equal(calls[0]?.key, calls[1]?.key);
    assert.match(String(calls[0]?.props?.["trackingUrl"]), /\/rastreio#pedido=11111111-1111-4111-8111-111111111111&acesso=[a-f0-9]{64}$/);
    assert.equal(calls[0]?.props?.["trackingCode"], "LA123456789BR");
  } finally {
    if (previous === undefined) delete process.env["LOVABLE_API_KEY"]; else process.env["LOVABLE_API_KEY"] = previous;
  }
});
it("resending a failed email uses a fresh key per event because the API rejects reuse of a failed run", async () => {
  const previous = process.env["LOVABLE_API_KEY"];
  process.env["LOVABLE_API_KEY"] = "synthetic-test-secret";
  try {
    const keys: Array<string | undefined> = [];
    const sender: Parameters<typeof sendPaidOrderEmail>[2] = async (_template, _to, options) => {
      keys.push(options?.idempotencyKey);
      return { sent: true };
    };
    const admin = fakeAdmin("pago", "2026-11-06T13:17:00Z", "erro");
    await resendPaidOrderEmail(admin, "order", "event-one", sender);
    await resendPaidOrderEmail(admin, "order", "event-one", sender);
    await resendPaidOrderEmail(admin, "order", "event-two", sender);
    assert.deepEqual(keys, [
      "paid-order-confirmation-resend-order-event-one",
      "paid-order-confirmation-resend-order-event-one",
      "paid-order-confirmation-resend-order-event-two",
    ]);
  } finally {
    if (previous === undefined) delete process.env["LOVABLE_API_KEY"]; else process.env["LOVABLE_API_KEY"] = previous;
  }
});
it("resending an in-flight email keeps the automatic key so an ambiguous attempt never duplicates", async () => {
  const previous = process.env["LOVABLE_API_KEY"];
  process.env["LOVABLE_API_KEY"] = "synthetic-test-secret";
  try {
    const keys: Array<string | undefined> = [];
    const sender: Parameters<typeof sendPaidOrderEmail>[2] = async (_template, _to, options) => {
      keys.push(options?.idempotencyKey);
      return { sent: true };
    };
    const admin = fakeAdmin("pago", "2026-11-06T13:17:00Z", "enviando");
    await resendPaidOrderEmail(admin, "order", "event-one", sender);
    assert.deepEqual(keys, ["paid-order-confirmation-11111111-1111-4111-8111-111111111111"]);
  } finally {
    if (previous === undefined) delete process.env["LOVABLE_API_KEY"]; else process.env["LOVABLE_API_KEY"] = previous;
  }
});
it("resending an accepted email uses a new key stable for that admin event", async () => {
  const previous = process.env["LOVABLE_API_KEY"];
  process.env["LOVABLE_API_KEY"] = "synthetic-test-secret";
  try {
    const keys: Array<string | undefined> = [];
    const sender: Parameters<typeof sendPaidOrderEmail>[2] = async (_template, _to, options) => {
      keys.push(options?.idempotencyKey);
      return { sent: true };
    };
    const admin = fakeAdmin("pago", "2026-11-06T13:17:00Z", "enviado");
    await resendPaidOrderEmail(admin, "order", "event-one", sender);
    await resendPaidOrderEmail(admin, "order", "event-one", sender);
    assert.deepEqual(keys, [
      "paid-order-confirmation-resend-order-event-one",
      "paid-order-confirmation-resend-order-event-one",
    ]);
  } finally {
    if (previous === undefined) delete process.env["LOVABLE_API_KEY"]; else process.env["LOVABLE_API_KEY"] = previous;
  }
});
it("logs the paid-order send and routes the button through the opening counter", async () => {
  const previous = process.env["LOVABLE_API_KEY"];
  process.env["LOVABLE_API_KEY"] = "synthetic-test-secret";
  const token = "c".repeat(64);
  const updates: Record<string, unknown>[] = [];
  const order = { id: "11111111-1111-4111-8111-111111111111", status: "pago", payment_verified_at: "2026-11-06T13:17:00Z",
    tracking_access_hash: "a".repeat(64), customer: { nome: "Teste" }, email: "test@example.invalid", amount: 79.9,
    items: [{ id: "front", title: "Esteira", quantity: 1 }], tracking_code: null };
  const admin = { from: (table: string) => {
    const chain: Record<string, unknown> = {};
    Object.assign(chain, {
      select: () => chain, eq: () => chain, in: () => chain, upsert: async () => ({ error: null }),
      update: (patch: Record<string, unknown>) => { updates.push(patch); return chain; },
      order: async () => ({ data: [model], error: null }),
      maybeSingle: async () => ({ data: table === "order_email_sends" ? { id: "log", open_token: token } : order, error: null }),
      then: (resolve: (v: unknown) => void) => resolve({ error: null }),
    });
    return chain;
  } } as unknown as Parameters<typeof sendPaidOrderEmail>[0];
  try {
    let props: Record<string, unknown> | undefined;
    await sendPaidOrderEmail(admin, order.id, async (_t, _to, options) => { props = options?.templateData; return { sent: true }; });
    assert.equal(props?.["trackingUrl"], `https://esteiratkbr.lovable.app/api/public/email/click/${token}`);
    assert.equal(props?.["openPixelUrl"], `https://esteiratkbr.lovable.app/api/public/email/open/${token}`);
    assert.equal(updates.at(-1)?.["status"], "enviado");
  } finally {
    if (previous === undefined) delete process.env["LOVABLE_API_KEY"]; else process.env["LOVABLE_API_KEY"] = previous;
  }
});
