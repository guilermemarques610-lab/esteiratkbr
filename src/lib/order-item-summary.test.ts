import { it } from "node:test";
import assert from "node:assert/strict";
import { shortItemName, summarizeOrderItems } from "./order-item-summary";

// Snapshots really stored in pix_orders.items.
const esteira = { id: "ref-20455-0", title: "Esteira Elétrica Ergométrica Ginástica Corrida Dobrável — 120V", price: 79.9, quantity: 1 };
const esteira220 = { id: "ref-20455-1", title: "Esteira Elétrica Ergométrica Ginástica Corrida Dobrável — 220V", price: 79.9, quantity: 1 };
const bicicleta = { id: "ref-20450-0", title: "Bicicleta Spinning Ergométrica Para Exercícios Com Monitor Profissional Sport Suporta até 120kg — Preta", price: 77.9, quantity: 1 };

it("shows the bought products by their short name, separated by commas", () => {
  assert.equal(
    summarizeOrderItems([
      { ...esteira, quantity: 2 },
      bicicleta,
    ]),
    "Esteira elétrica x2, Bicicleta spinning",
  );
});

it("merges the same product bought in two variants into one short line", () => {
  assert.equal(summarizeOrderItems([esteira, esteira220]), "Esteira elétrica x2");
});

it("shortens upsell snapshots whose id is not in the catalog by matching the title", () => {
  assert.equal(
    shortItemName({ id: "upsell-bicicleta-spinning", title: "Bicicleta Spinning Ergométrica Para Exercícios Com Monitor Profissional Sport Suporta até 120kg", quantity: 1 }),
    "Bicicleta spinning",
  );
});

it("falls back to the first words of an unknown product name", () => {
  assert.equal(shortItemName({ id: "x-1", title: "Ventilador de Mesa Silencioso com 3 Velocidades", quantity: 1 }), "Ventilador de Mesa");
});

it("returns nothing when the snapshot has no items", () => {
  assert.equal(summarizeOrderItems(null), "");
});
