import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { paradisePayload } from "./paradise.server";

const base = {
  amount: 109.8, shippingFee: 0, externalRef: "ped-1",
  items: [{ id: "ref-20455", title: "STEPUP", price: 89.9, quantity: 1 }, { id: "garantia", title: "STEPUP", price: 19.9, quantity: 1 }],
  customer: { nome: "Cliente Teste", email: "c@exemplo.com", telefone: "11999998888", documento: "52998224725" },
};

describe("Paradise payload", () => {
  it("sends the total in cents and skips product hash validation", () => {
    const p = paradisePayload(base);
    assert.equal(p.amount, 10980);
    assert.equal((p as any).source, "api_externa");
    assert.equal(p.reference, "ped-1");
  });
  it("rejects a total that differs from the items", () => {
    assert.throws(() => paradisePayload({ ...base, amount: 99 }));
  });
});

describe("Paradise productHash", () => {
  it("sends the mapped product hash instead of api_externa", () => {
    const body: any = paradisePayload({ ...base, externalRef: "r1" } as any, { [(base as any).items[0].id]: "prod_abc" });
    assert.equal(body.productHash, "prod_abc");
    assert.equal(body.source, undefined);
  });
});
