import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizeQuantity } from "./quantity";

describe("checkout quantity consistency", () => {
  it("never exceeds the payment limit of 99 units", () => {
    assert.equal(normalizeQuantity(100), 99);
    assert.equal(normalizeQuantity(99), 99);
  });
  it("keeps positive whole quantities", () => {
    assert.equal(normalizeQuantity(0), 1);
    assert.equal(normalizeQuantity(2.6), 3);
    assert.equal(normalizeQuantity(Infinity), 1);
  });
});