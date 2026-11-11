import { it } from "node:test";
import assert from "node:assert/strict";
import { findSavedTrackingOrders, recoveryEmailSchema } from "./tracking-recovery";

const order = { id: "22222222-2222-4222-8222-222222222222", total: 79.9, email: "buyer@example.invalid", trackingToken: "a".repeat(64) };
it("finds the saved purchase for the entered email", () => {
  assert.deepEqual(findSavedTrackingOrders([order], " Buyer@Example.invalid "), [order]);
});
it("does not select another buyer's order", () => {
  assert.deepEqual(findSavedTrackingOrders([order], "other@example.invalid"), []);
});
it("does not unlock purchases without a saved private access", () => {
  assert.deepEqual(findSavedTrackingOrders([{ id: order.id, total: order.total, email: order.email }], order.email), []);
});
it("does not unlock purchases on another device without saved orders", () => {
  assert.deepEqual(findSavedTrackingOrders([], order.email), []);
});
it("keeps each saved purchase for this buyer available separately", () => {
  const second = { ...order, id: "33333333-3333-4333-8333-333333333333", trackingToken: "b".repeat(64) };
  assert.deepEqual(findSavedTrackingOrders([order, second], order.email), [order, second]);
});
it("rejects invalid email", () => {
  assert.throws(() => recoveryEmailSchema.parse({ email: "invalid" }));
});