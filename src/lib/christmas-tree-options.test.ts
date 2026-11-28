import assert from "node:assert/strict";
import { it } from "node:test";
import { christmasTreeOptionLabel } from "./christmas-tree-options";

it("identifica os 800, 1.100 e 1.500 galhos por altura", () => {
  assert.equal(christmasTreeOptionLabel("ref-20457", "1,80 m"), "1,80 m - 800 galhos");
  assert.equal(christmasTreeOptionLabel("ref-20457", "2,10 m"), "2,10 m - 1.100 galhos");
  assert.equal(christmasTreeOptionLabel("ref-20457", "2,40 m"), "2,40 m - 1.500 galhos");
  assert.equal(christmasTreeOptionLabel("ref-other", "1,80 m"), "1,80 m");
});