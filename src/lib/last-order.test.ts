import { it } from "node:test";
import assert from "node:assert/strict";
import { paidOrderTrackingHash, parseLastOrder, readLastOrder, readPaidOrders, readTrackingRecoveryOrders, saveLastOrder, saveTrackingCandidate } from "./last-order";

it("saves and restores the paid order for the thank-you page", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
  saveLastOrder({ id: "abc-123", total: 79.9, email: "comprador@teste.com" }, storage);
  assert.deepEqual(readLastOrder(storage), { id: "abc-123", total: 79.9, email: "comprador@teste.com" });
  saveLastOrder({ id: "abc-123", total: 109.8, email: "comprador@teste.com" }, storage);
  assert.equal(readLastOrder(storage)?.total, 109.8);
});

it("keeps the order during navigation even when storage is blocked", () => {
  const storage = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
  saveLastOrder({ id: "xyz-9", total: 49.9, email: "" }, storage);
  assert.deepEqual(readLastOrder(storage), { id: "xyz-9", total: 49.9, email: "" });
});

it("keeps a generated Pix for recovery without treating it as a paid order", () => {
  const values = new Map<string, string>();
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
  const candidate = { id: "pix-1", total: 89.9, email: "buyer@example.invalid", trackingToken: "a".repeat(64) };
  saveTrackingCandidate(candidate, storage);
  assert.deepEqual(readPaidOrders(storage), []);
  assert.deepEqual(readLastOrder(storage), null);
  assert.deepEqual(readTrackingRecoveryOrders(storage), [candidate]);
  saveLastOrder(candidate, storage);
  assert.deepEqual(readPaidOrders(storage), [candidate]);
  assert.deepEqual(readTrackingRecoveryOrders(storage), [candidate]);
});

it("rejects corrupt or incomplete saved orders", () => {
  assert.equal(parseLastOrder('{"id":"abc"}'), null);
  assert.equal(parseLastOrder('{"id":"abc","total":"79,90","email":""}'), null);
  assert.equal(parseLastOrder("invalid"), null);
});

it("opens /rastreio using only the paid order's own private capability", () => {
  const order = { id: "11111111-1111-4111-8111-111111111111", total: 79.9, email: "teste@example.invalid", trackingToken: "a".repeat(64) };
  assert.equal(paidOrderTrackingHash(order), `pedido=${order.id}&acesso=${"a".repeat(64)}`);
  assert.equal(paidOrderTrackingHash({ ...order, trackingToken: "invalid" }), null);
  assert.equal(paidOrderTrackingHash({ id: order.id, total: 79.9, email: "" }), null);
});

it("preserves each paid Front and offer with its own items and access after navigation", () => {
  const values = new Map<string, string>();
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
  const front = { id: "front", total: 79.9, email: "teste@example.invalid", trackingToken: "a".repeat(64), items: [{ id: "ref-20455", title: "Esteira", quantity: 1, price: 79.9 }] };
  const offer = { id: "up1", total: 79.9, email: front.email, trackingToken: "b".repeat(64), items: [{ id: "upsell-bicicleta-spinning", title: "Bicicleta", quantity: 1, price: 79.9 }] };
  saveLastOrder(front, storage);
  saveLastOrder(offer, storage);
  saveLastOrder(offer, storage);
  assert.deepEqual(readPaidOrders(storage), [front, offer]);
  assert.deepEqual(readLastOrder(storage), offer);
});
