import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertCatalogAdmin } from "./catalog-access";

describe("private catalog access", () => {
  it("allows only a confirmed administrator", () => {
    assert.doesNotThrow(() => assertCatalogAdmin(true, null));
    for (const role of [false, null, undefined, "admin"]) {
      assert.throws(() => assertCatalogAdmin(role, null));
    }
  });
  it("denies access when role validation fails", () => {
    assert.throws(() => assertCatalogAdmin(true, new Error("unavailable")));
  });
});