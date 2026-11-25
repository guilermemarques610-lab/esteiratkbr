import { it } from "node:test";
import assert from "node:assert/strict";
import { classifyStoneAudit, extractStoneLocationId, STONE_DISCOVERY_URL, stoneAmountToCents, summarizeStoneAudits } from "./stone-pix-audit";
import { createStoneClient, StoneLookupError } from "./stone-pix-audit.server";

const locationId = "01a2105e-d80b-706d-b5fb-66c20321dbbf";

it("extrai apenas uma location Stone válida do BR Code", () => {
  assert.equal(extractStoneLocationId(`00020126https://pix.stone.com.br/pix/v2/${locationId}52040000`), locationId);
  assert.equal(extractStoneLocationId(`https://pix.stone.com.br.evil.example/pix/v2/${locationId}`), null);
  assert.equal(extractStoneLocationId("00020126br.gov.bcb.pix"), null);
});

it("converte o valor decimal da Stone em centavos exatos", () => {
  assert.equal(stoneAmountToCents("99.90"), 9990);
  assert.equal(stoneAmountToCents("0.01"), 1);
  assert.equal(stoneAmountToCents("129.9"), 12990);
  assert.equal(stoneAmountToCents("99,90"), null);
  assert.equal(stoneAmountToCents("-1.00"), null);
});

it("diferencia pagamentos coincidentes, desvio de status e valor divergente", () => {
  assert.equal(classifyStoneAudit("gerado", 9990, "CONCLUIDA", 9990), "paid_missing_locally");
  assert.equal(classifyStoneAudit("pago", 9990, "ATIVA", 9990), "paid_missing_stone");
  assert.equal(classifyStoneAudit("pago", 9990, "CONCLUIDA", 9990), "matched_paid");
  assert.equal(classifyStoneAudit("gerado", 9990, "ATIVA", 9990), "matched_unpaid");
  assert.equal(classifyStoneAudit("gerado", 9990, "CONCLUIDA", 8990), "amount_mismatch");
});

it("resume pagamentos, desvios e valor não reconhecido sem contar falhas como desvio", () => {
  assert.deepEqual(summarizeStoneAudits([
    { order_status: "pago", stone_status: "CONCLUIDA", order_amount_cents: 10000, stone_amount_cents: 10000, outcome: "matched_paid" },
    { order_status: "gerado", stone_status: "CONCLUIDA", order_amount_cents: 5000, stone_amount_cents: 5000, outcome: "paid_missing_locally" },
    { order_status: "gerado", stone_status: "ATIVA", order_amount_cents: 2000, stone_amount_cents: 2000, outcome: "matched_unpaid" },
    { order_status: "pago", stone_status: "ATIVA", order_amount_cents: 3000, stone_amount_cents: 3000, outcome: "paid_missing_stone" },
    { order_status: "pago", stone_status: "CONCLUIDA", order_amount_cents: 4000, stone_amount_cents: 4500, outcome: "amount_mismatch" },
    { order_status: "gerado", stone_status: null, order_amount_cents: 1000, stone_amount_cents: null, outcome: "check_failed" },
  ]), {
    audited: 6,
    matchedPaid: 1,
    matchedUnpaid: 1,
    paidMissingLocally: 1,
    paidMissingStone: 1,
    amountMismatch: 1,
    failed: 1,
    paidProcessor: 3,
    paidGateway: 3,
    divergent: 3,
    missingProcessorCents: 5000,
    divergencePercent: 100,
  });
});

function base64Url(value: Uint8Array | string) {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  return btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

async function signedStoneResponse(payload: unknown) {
  const keys = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  );
  const jwk = await crypto.subtle.exportKey("jwk", keys.publicKey) as JsonWebKey & { kid?: string };
  jwk.kid = "stone-test-key";
  jwk.use = "sig";
  jwk.alg = "RS256";
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT", jku: STONE_DISCOVERY_URL, kid: "stone-test-key" }));
  const body = base64Url(JSON.stringify(payload));
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keys.privateKey, new TextEncoder().encode(`${header}.${body}`));
  return { jwk, jws: `${header}.${body}.${base64Url(new Uint8Array(signature))}` };
}

it("aceita somente resposta JWS assinada pela chave pública da Stone", async () => {
  const { jwk, jws } = await signedStoneResponse({ status: "CONCLUIDA", txid: "tx1", valor: { original: "99.90" }, devedor: { nome: "não retornar" } });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async input => String(input) === STONE_DISCOVERY_URL
    ? Response.json({ keys: [jwk] })
    : new Response(jws, { headers: { "content-type": "application/jose" } });
  try {
    const result = await createStoneClient().lookup(locationId);
    assert.deepEqual(result, { status: "CONCLUIDA", amountCents: 9990, txid: "tx1" });
    assert.equal("devedor" in result, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

it("rejeita payload adulterado mesmo com formato JWS válido", async () => {
  const { jwk, jws } = await signedStoneResponse({ status: "ATIVA", valor: { original: "99.90" } });
  const [header, , signature] = jws.split(".");
  const tamperedPayload = base64Url(JSON.stringify({ status: "CONCLUIDA", valor: { original: "99.90" } }));
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async input => String(input) === STONE_DISCOVERY_URL
    ? Response.json({ keys: [jwk] })
    : new Response(`${header}.${tamperedPayload}.${signature}`, { headers: { "content-type": "application/jose" } });
  try {
    await assert.rejects(() => createStoneClient().lookup(locationId), error => error instanceof StoneLookupError && error.category === "invalid_signature");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
