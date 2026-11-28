import { test } from "node:test";
import assert from "node:assert/strict";
import { findKirvusCharge, shouldCheckKirvusNotification } from "./kirvus.server";
import { observePayment } from "./payment-observation.server";

test("paid orders still reconcile Korvex MED reversals and refunds", () => {
  assert.equal(shouldCheckKirvusNotification("pago", "TRANSACTION_CHARGED_BACK"), true);
  assert.equal(shouldCheckKirvusNotification("pago", "TRANSACTION_REFUNDED"), true);
  assert.equal(shouldCheckKirvusNotification("pago", "TRANSACTION_PAID"), false);
  assert.equal(shouldCheckKirvusNotification("pendente", "TRANSACTION_PAID"), true);
});

function fixture(verified = true, failReversal = false, deliver = false) {
  const reversals = new Map<string, Record<string, unknown>>();
  const paid = { transaction_id: "exact_KORVEX-123", payload: { transaction_id: "exact_KORVEX-123", status: "paid", amount: 109.8, currency: "BRL" } };
  const client = {
    from(table: string) {
      const query = {
        error: null,
        select: (_fields: string) => query,
        eq: (_key: string, _value: unknown) => query,
        maybeSingle: async () => ({ data: table === "pix_orders" ? { vantra_enabled: true, payment_verified_at: verified ? "2026-11-28T18:00:00Z" : null } : paid, error: null }),
        upsert: async (row: Record<string, unknown>, options: { ignoreDuplicates: boolean }) => {
          if (table === "vantra_deliveries") {
            if (failReversal) return { error: new Error("database unavailable") };
            assert.equal(options.ignoreDuplicates, true);
            const key = String(row["order_id"]) + ":" + String(row["status"]);
            if (!reversals.has(key)) reversals.set(key, row);
          }
          return { error: null };
        },
        update: (_row: Record<string, unknown>) => query,
        neq: async () => ({ error: null }),
      };
      return query;
    },
    rpc: async () => ({ data: deliver ? [...reversals.values()].map(row => ({ id: "reversal-123", attempts: 1, payload: row["payload"] })) : [], error: null }),
  };
  return { client: client as unknown as Parameters<typeof observePayment>[0], reversals };
}

test("confirmed MED reversal enters Vantra outbox once with the exact charge and full amount", async () => {
  const { client, reversals } = fixture();
  await observePayment(client, "order-123", "korvex", "webhook_lookup", "CHARGED_BACK");
  await observePayment(client, "order-123", "korvex", "webhook_lookup", "CHARGED_BACK");
  await observePayment(client, "order-123", "korvex", "webhook_lookup", "REFUNDED");
  assert.equal(reversals.size, 1);
  assert.deepEqual(reversals.get("order-123:refunded")?.["payload"], {
    transaction_id: "exact_KORVEX-123", status: "refunded", amount: 109.8, currency: "BRL", event_id: "order-123:refunded",
  });
});

test("MED in analysis is never sent as a completed reversal", async () => {
  const { client, reversals } = fixture();
  await observePayment(client, "order-123", "korvex", "webhook_lookup", "DISPUTE_OPENED");
  assert.equal(reversals.size, 0);
});

test("unverified payment cannot create a Vantra reversal", async () => {
  const { client, reversals } = fixture(false);
  await observePayment(client, "order-123", "korvex", "webhook_lookup", "CHARGED_BACK");
  assert.equal(reversals.size, 0);
});

test("failed reversal persistence is surfaced so the provider can retry", async () => {
  const { client } = fixture(true, true);
  await assert.rejects(observePayment(client, "order-123", "korvex", "webhook_lookup", "CHARGED_BACK"), /database unavailable/);
});

test("Korvex verified CHARGED_BACK travels through observation and delivery to Vantra with mocked services only", async () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env["VANTRA_WEBHOOK_URL"];
  const sent: unknown[] = [];
  const { client } = fixture(true, false, true);
  try {
    process.env["VANTRA_WEBHOOK_URL"] = "https://vantratrack.com/isolated-test";
    globalThis.fetch = async (input, options) => {
      const url = String(input);
      if (url.startsWith("https://api.korvexgateway.com/v1/gateway/transactions?")) {
        assert.equal(options?.method, "GET");
        return Response.json({ data: [{ id: "exact_KORVEX-123", status: "CHARGED_BACK", chargeAmount: 109.8, currency: "BRL" }] });
      }
      assert.equal(url, "https://vantratrack.com/isolated-test");
      assert.equal(options?.method, "POST");
      sent.push(JSON.parse(String(options?.body)));
      return new Response(null, { status: 204 });
    };
    assert.equal(shouldCheckKirvusNotification("pago", "TRANSACTION_CHARGED_BACK"), true);
    const charge = await findKirvusCharge({ provider: "korvex", publicKey: "synthetic-public", secretKey: "synthetic-secret", webhookUrl: null }, "exact_KORVEX-123");
    assert.equal(charge.paid, false);
    assert.equal(charge.amount, 109.8);
    await observePayment(client, "order-123", "korvex", "webhook_lookup", charge.status);
    assert.deepEqual(sent, [{ transaction_id: "exact_KORVEX-123", status: "refunded", amount: 109.8, currency: "BRL", event_id: "order-123:refunded" }]);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) delete process.env["VANTRA_WEBHOOK_URL"];
    else process.env["VANTRA_WEBHOOK_URL"] = originalUrl;
  }
});