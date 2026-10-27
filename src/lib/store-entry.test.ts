import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { storeEntrySearch } from "./store-entry";

describe("public store entry", () => {
  it("returns to the ergonomic treadmill even from another product", () => {
    assert.equal(storeEntrySearch({ id: "ref-20449" })["id"], "ref-20455");
  });
  it("preserves campaign attribution without reopening product options", () => {
    assert.deepEqual(storeEntrySearch({ ttclid: "campaign", utm_source: "tiktok", add: "1" }), {
      ttclid: "campaign", utm_source: "tiktok", id: "ref-20455",
    });
  });
});