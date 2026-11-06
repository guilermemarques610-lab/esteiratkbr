import { test } from "node:test";
import assert from "node:assert/strict";
import { deliverVantra } from "./vantra-delivery.server";
test("failed webhook is saved for retry and success is acknowledged without changing transaction ID",async()=>{
  const original=globalThis.fetch; const saved:Record<string,unknown>[]=[]; let sent:Record<string,unknown>={};
  const row={id:"delivery",attempts:2,payload:{transaction_id:"EXACT_gateway-123",status:"pending",amount:47.9,currency:"BRL"}};
  const client={rpc:async()=>({data:[row],error:null}),from:()=>({update:(value:Record<string,unknown>)=>{saved.push(value);return{eq:()=>({eq:async()=>({error:null})})};}})};
  try {
    globalThis.fetch=async(_url,options)=>{sent=JSON.parse(String(options?.body));return new Response(null,{status:503});};
    await deliverVantra(client as unknown as Parameters<typeof deliverVantra>[0],"https://vantratrack.com/test");
    assert.equal(sent["transaction_id"],"EXACT_gateway-123");assert.equal(sent["amount"],47.9);assert.equal(saved[0]?.["delivered_at"],undefined);assert.equal(typeof saved[0]?.["next_attempt_at"],"string");
    globalThis.fetch=async()=>new Response(null,{status:204});
    await deliverVantra(client as unknown as Parameters<typeof deliverVantra>[0],"https://vantratrack.com/test");
    assert.equal(typeof saved[1]?.["delivered_at"],"string");
  } finally {globalThis.fetch=original;}
});