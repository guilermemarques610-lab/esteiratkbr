import { it } from "node:test";
import assert from "node:assert/strict";
import { claimVerifiedPayment } from "./payment-confirmation.server";
it("webhook e consulta concorrentes só ganham uma confirmação e gravam as datas juntas", async () => {
  let paid = false;
  const updates: Record<string,string>[] = [];
  const client = { from: () => ({ update: (values: Record<string,string>) => {
    updates.push(values);
    const chain = {
      eq: (key:string,value:string) => { assert.equal(key,"id");assert.equal(value,"order1");return chain; },
      neq: (key:string,value:string) => { assert.equal(key,"status");assert.equal(value,"pago");return chain; },
      select: () => chain,
      maybeSingle: async () => { if (paid) return {data:null,error:null};paid=true;return {data:{id:"order1"},error:null}; },
    };
    return chain;
  } }) } as unknown as Parameters<typeof claimVerifiedPayment>[0];
  const results = await Promise.all([claimVerifiedPayment(client,"order1","2026-11-06T14:00:00Z"),claimVerifiedPayment(client,"order1","2026-11-06T14:00:00Z")]);
  assert.deepEqual(results,[true,false]);
  assert.deepEqual(updates[0],{status:"pago",paid_at:"2026-11-06T14:00:00Z",payment_verified_at:"2026-11-06T14:00:00Z"});
});