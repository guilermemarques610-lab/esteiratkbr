import { it } from "node:test";
import assert from "node:assert/strict";
import { parseLastOrder, readLastOrder, saveLastOrder } from "./last-order";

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

it("rejects corrupt or incomplete saved orders", () => {
  assert.equal(parseLastOrder('{"id":"abc"}'), null);
  assert.equal(parseLastOrder('{"id":"abc","total":"79,90","email":""}'), null);
  assert.equal(parseLastOrder("invalid"), null);
});
