import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isValidPresellCoupon } from "./presell-coupon";

describe("cupom da pré-sell", () => {
  it("libera a oferta com o código 75OFF", () => {
    assert.equal(isValidPresellCoupon("75OFF"), true);
    assert.equal(isValidPresellCoupon(" 75off "), true);
  });
  it("exige apenas 75 no início", () => {
    assert.equal(isValidPresellCoupon("75"), true);
    assert.equal(isValidPresellCoupon("75xyz"), true);
  });
  it("não libera sem 75 no início", () => {
    assert.equal(isValidPresellCoupon(""), false);
    assert.equal(isValidPresellCoupon("7"), false);
    assert.equal(isValidPresellCoupon("74OFF"), false);
    assert.equal(isValidPresellCoupon("X75OFF"), false);
    assert.equal(isValidPresellCoupon("DESCONTO"), false);
  });
});
