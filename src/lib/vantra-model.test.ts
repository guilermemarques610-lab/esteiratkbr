import { test } from "node:test";
import assert from "node:assert/strict";
import { purchaseMetadata, vantraRetryMs, campaignDestination, consolidatedVantraItems } from "./vantra-model";
test("front and additional purchases are identified by catalog ID, not price", () => {
  assert.deepEqual(purchaseMetadata([{ id:"ref-20455" }]),{ role:"front" });
  assert.deepEqual(purchaseMetadata([{ id:"ref-20449" }]),{ role:"additional" });
});
test("first and second upsell use correct offer indexes", () => {
  assert.deepEqual(purchaseMetadata([{id:"upsell-bicicleta-spinning"}]),{role:"upsell",offerIndex:1});
  assert.deepEqual(purchaseMetadata([{id:"upsell-partybox-stage-320"}]),{role:"upsell",offerIndex:2});
});
test("downsell remains a separate purchase role", () => {
  assert.deepEqual(purchaseMetadata([{id:"downsell-jbl-charge-6-final"}]),{role:"downsell",offerIndex:3});
});
test("all campaign query bytes survive offer redirects", () => {
  const query="?utm_source=tiktok&utm_medium=paid&utm_campaign=abc&utm_content=a%20b&utm_term=c&ttclid=TESTE_123&x=1&x=2";
  assert.equal(campaignDestination("/upsell2",query),`/upsell2${query}`);
});
test("failed delivery backoff increases and is capped at one hour", () => {
  assert.equal(vantraRetryMs(1),30000); assert.equal(vantraRetryMs(2),60000); assert.equal(vantraRetryMs(10),3600000);
});
test("bump in the same Pix is one sale whose parts equal the decimal total", () => {
  const parts = consolidatedVantraItems([{id:"main",price:39.9,quantity:1},{id:"bump",price:8,quantity:1}],0,["bump"]);
  assert.deepEqual(parts,[{role:"front",amount:39.9},{role:"order_bump",amount:8}]);
  assert.equal(Math.round((parts ?? []).reduce((sum,p)=>sum+p.amount,0)*100)/100,47.9);
});