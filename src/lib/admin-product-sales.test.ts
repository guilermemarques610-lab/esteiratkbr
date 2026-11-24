import { test } from "node:test";
import assert from "node:assert/strict";
import { productSales } from "./admin-product-sales";

const since = "2026-11-24T03:00:00Z";
const until = "2026-11-25T03:00:00Z";
const order = {
  id: "paid", status: "pago", payment_verified_at: "2026-11-24T21:39:36Z", paid_at: "2026-11-24T21:39:36Z",
  items: [{ id: "ref-20454-0", title: "Caixa de som JBL", quantity: 3 }],
};

test("three units in one approved purchase count as three units and one order", () => {
  const rows = productSales([order, order], since, until);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.units, 3);
  assert.equal(rows[0]?.orders, 1);
});

test("pending and unverified payments never count as product sales", () => {
  assert.deepEqual(productSales([{ ...order, status: "gerado" }, { ...order, id: "unverified", payment_verified_at: null }], since, until), []);
});

test("payment time determines the period, with exclusive upper bound", () => {
  const rows = productSales([{ ...order, paid_at: since }, { ...order, id: "next-day", paid_at: until }, { ...order, id: "previous-day", paid_at: "2026-11-24T02:59:59Z" }], since, until);
  assert.equal(rows[0]?.units, 3);
  assert.equal(rows[0]?.orders, 1);
});

test("product variants are combined without double-counting the purchase", () => {
  const rows = productSales([{ ...order, items: [
    { id: "ref-20456-0", title: "Ar Condicionado Split LG — 9000 BTUs", quantity: 1 },
    { id: "ref-20456-1", title: "Ar Condicionado Split LG — 12000 BTUs", quantity: 2 },
  ] }], since, until);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.units, 3);
  assert.equal(rows[0]?.orders, 1);
});

test("legacy bicycle snapshots and catalog names combine despite capitalization", () => {
  const rows = productSales([{ ...order, items: [
    { id: "ref-20450-0", title: "Bicicleta Spinning Ergométrica", quantity: 4 },
    { id: "legacy-bike", title: "Bicicleta spinning — Preta", quantity: 3 },
  ] }], since, until);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.units, 7);
  assert.equal(rows[0]?.orders, 1);
});