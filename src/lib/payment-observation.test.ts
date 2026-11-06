import { it } from "node:test";
import assert from "node:assert/strict";
import { observePayment } from "./payment-observation.server";
type Client = Parameters<typeof observePayment>[0];
it("repetir o estado do provedor usa chave única e não pode substituir pago", async () => {
  const keys: string[] = []; const filters: unknown[][] = [];
  const chain = { eq: (...args: unknown[]) => { filters.push(args); return chain; }, neq: (...args: unknown[]) => { filters.push(args); return Promise.resolve({ error:null }); } };
  const client = { from: (table: string) => ({
    upsert: (row: {event_key:string}, options: {ignoreDuplicates:boolean}) => { assert.equal(table,"payment_observations"); assert.equal(options.ignoreDuplicates,true); keys.push(row.event_key); return Promise.resolve({error:null}); },
    update: (row: {status:string}) => { assert.equal(row.status,"expirado"); return chain; },
  }) } as unknown as Client;
  await observePayment(client,"order1","kirvus","webhook_lookup","EXPIRED");
  await observePayment(client,"order1","kirvus","webhook_lookup","EXPIRED");
  assert.equal(keys[0],keys[1]);
  assert.deepEqual(filters.filter(f => f[0]==="status"),[["status","pago"],["status","pago"]]);
});
it("pendente ou erro de integração não inventam recusa nem expiração", async () => {
  let updates = 0;
  const client = { from: () => ({ upsert: () => Promise.resolve({error:null}), update: () => { updates++; throw new Error("não deveria atualizar"); } }) } as unknown as Client;
  await observePayment(client,"order1","kirvus","poll","pending");
  await observePayment(client,"order1","kirvus","webhook","lookup_error");
  assert.equal(updates,0);
});