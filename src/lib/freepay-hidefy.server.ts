import { requirePaymentCustomer } from "./payment-customer";
import { providerBases } from "./payment-providers";
import { GATEWAY_ITEM_NAME } from "./gateway-identity";
/**
 * FreePay (https://www.freepaybrasil.com/docs) e HideFy (doc enviado pelo lojista).
 * Ambas cobram em centavos inteiros. Server-only: chaves nunca chegam ao navegador.
 * - FreePay: Basic base64(public:secret); POST /v1/payment-transaction/create; GET /v1/payment-transaction/info/{id};
 *   aviso sem assinatura -> token aleatório por pedido na postback_url + consulta autenticada.
 * - HideFy: Bearer sk_; POST /charges com Idempotency-Key; GET /charges/{id};
 *   aviso assinado (X-HideFy-Signature HMAC-SHA256 de "t.corpo", tolerância 300 s) + consulta autenticada.
 */
type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
export type ProviderCategory = "provider_failure" | "transport" | "invalid_response" | "missing_pix" | "invalid_document" | "invalid_email" | "invalid_phone" | "amount_mismatch" | "rate_limited" | "acquirer_unavailable";

export class PixProviderRequestError extends Error {
  constructor(public readonly status: number, public readonly category: ProviderCategory = "provider_failure") { super(`Pix HTTP ${status}`); }
}
export class PixProviderResponseError extends Error {
  constructor(public readonly category: ProviderCategory) { super("A plataforma não confirmou um código Pix utilizável."); }
}

export type PixInput = {
  amount: number;
  items: { id: string; title: string; price: number; quantity: number }[];
  shippingFee?: number;
  customer: { nome?: string; email?: string; telefone?: string; documento?: string };
  externalRef?: string | null;
  postbackUrl?: string | null;
};
const cents = (v: number) => Math.round(Number(v) * 100);
const digits = (v?: string) => (v ?? "").replace(/\D/g, "");

function totals(input: PixInput) {
  requirePaymentCustomer({ email: input.customer.email ?? "", documento: input.customer.documento ?? "" });
  if (!input.externalRef) throw new Error("Pedido sem identificador.");
  const items = input.items.map(i => ({ id: i.id.slice(0, 80), title: i.title.slice(0, 120), unit: cents(i.price), quantity: Math.max(1, Math.round(i.quantity)) }));
  const shipping = cents(input.shippingFee ?? 0);
  const total = items.reduce((a, i) => a + i.unit * i.quantity, 0) + shipping;
  if (total !== cents(input.amount) || total < 100) throw new Error("Valor do pedido inválido.");
  return { items, shipping, total };
}

function categoryFrom(body: unknown, status: number): ProviderCategory {
  if (status === 429) return "rate_limited";
  if (status === 502 || status === 503) return "acquirer_unavailable";
  const text = JSON.stringify(body ?? "").toLowerCase().slice(0, 4000);
  if (/amount_mismatch/.test(text)) return "amount_mismatch";
  if (/(document|cpf|cnpj)/.test(text)) return "invalid_document";
  if (/email/.test(text)) return "invalid_email";
  if (/(phone|telefone)/.test(text)) return "invalid_phone";
  return "provider_failure";
}

async function call(url: string, init: { method: "GET" | "POST"; headers: Record<string, string>; body?: unknown }) {
  let response: Response;
  try {
    response = await fetch(url, {
      method: init.method, redirect: "manual", signal: AbortSignal.timeout(20000),
      headers: { ...init.headers, Accept: "application/json", ...(init.body === undefined ? {} : { "Content-Type": "application/json" }) },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    });
  } catch { throw new PixProviderResponseError("transport"); }
  if (!response.ok) {
    let body: unknown = null;
    try { body = await response.json(); } catch { /* status is enough */ }
    throw new PixProviderRequestError(response.status, categoryFrom(body, response.status));
  }
  try { const t = await response.text(); return t ? JSON.parse(t) : null; } catch { throw new PixProviderResponseError("invalid_response"); }
}

function pickString(obj: any, keys: string[]): string | null {
  for (const k of keys) { const v = obj?.[k]; if (typeof v === "string" && v.trim()) return v.trim(); }
  return null;
}
export function randomToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), n => n.toString(16).padStart(2, "0")).join("");
}

/* ------------------------------ FreePay ------------------------------ */
export type FreepayCredentials = { publicKey: string; secretKey: string; webhookUrl: string | null };
export function freepayCredentialsFromRow(row: { provider?: string | null; public_key: string | null; secret_key: string | null; webhook_url: string | null } | null): FreepayCredentials | null {
  if (!row || row.provider !== "freepay" || !row.public_key?.trim() || !row.secret_key?.trim()) return null;
  return { publicKey: row.public_key.trim(), secretKey: row.secret_key.trim(), webhookUrl: row.webhook_url || null };
}
export async function getFreepayCredentials(client: AdminClient) {
  const { data, error } = await client.from("payment_apis").select("provider,public_key,secret_key,webhook_url").eq("provider", "freepay").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Não foi possível ler as credenciais FreePay.");
  return freepayCredentialsFromRow(data);
}
const freepayAuth = (c: FreepayCredentials) => ({ authorization: "Basic " + btoa(`${c.publicKey}:${c.secretKey}`) });

export function freepayPayload(input: PixInput) {
  const { items, shipping, total } = totals(input);
  const doc = digits(input.customer.documento);
  const lines = items.map(i => ({ title: i.title, unit_price: i.unit, quantity: i.quantity, tangible: true, external_ref: i.id }));
  // Frete vai como item para a soma dos itens bater exatamente com amount.
  if (shipping > 0) lines.push({ title: "Frete", unit_price: shipping, quantity: 1, tangible: false, external_ref: "frete" });
  return {
    amount: total, payment_method: "pix",
    ...(input.postbackUrl ? { postback_url: input.postbackUrl } : {}),
    customer: {
      name: (input.customer.nome || "Cliente").slice(0, 120), email: (input.customer.email ?? "").trim().slice(0, 160),
      document: { type: doc.length > 11 ? "cnpj" : "cpf", number: doc }, phone: digits(input.customer.telefone),
    },
    items: lines, pix: { expires_in_days: 1 },
    metadata: { provider_name: GATEWAY_ITEM_NAME, order_id: input.externalRef },
  };
}
export async function createFreepayCharge(creds: FreepayCredentials, input: PixInput) {
  const token = randomToken();
  const postbackUrl = input.postbackUrl ? `${input.postbackUrl}${input.postbackUrl.includes("?") ? "&" : "?"}t=${token}` : null;
  const raw: any = await call(`${providerBases.freepay}/payment-transaction/create`, { method: "POST", headers: freepayAuth(creds), body: freepayPayload({ ...input, postbackUrl }) });
  const tx = raw?.data ?? raw;
  const status = String(tx?.status ?? "").toUpperCase();
  if (["REFUSED", "ERROR", "FAILED"].includes(status)) throw new PixProviderRequestError(422, "provider_failure");
  const id = tx?.id != null ? String(tx.id) : "";
  const pix = tx?.pix ?? {};
  const code = pickString(pix, ["qr_code", "qrcode", "qrCode", "copy_paste", "copyPaste", "emv", "brcode", "code", "payload", "qr_code_text"]);
  if (!id || !code) throw new PixProviderResponseError("missing_pix");
  return { chargeId: id, qrcode: code, expiresAt: pickString(pix, ["expiration_date", "expires_at", "expirationDate", "expiresAt"]), webhookToken: token };
}
export async function findFreepayCharge(creds: FreepayCredentials, id: string) {
  const raw: any = await call(`${providerBases.freepay}/payment-transaction/info/${encodeURIComponent(id)}`, { method: "GET", headers: freepayAuth(creds) });
  const tx = raw?.data ?? raw;
  if (!tx || String(tx.id ?? id) !== id) throw new PixProviderResponseError("invalid_response");
  const status = String(tx.status ?? "").toUpperCase();
  // A consulta /info devolve o valor em reais (ex.: 99.9), diferente da criação, que recebe centavos.
  return { status, paid: status === "PAID", amount: Number(tx.amount ?? 0) };
}
export async function testFreepayConnection(creds: FreepayCredentials) {
  try { await call(`${providerBases.freepay}/payment-transaction/info/teste-conexao`, { method: "GET", headers: freepayAuth(creds) }); }
  catch (e) { if (!(e instanceof PixProviderRequestError && e.status === 404)) throw e; }
  return { ok: true, mensagem: "Conexão FreePay aprovada. A emissão do Pix será confirmada no primeiro pedido." };
}

/* ------------------------------ HideFy ------------------------------ */
export type HidefyCredentials = { secretKey: string; webhookSecret: string; webhookUrl: string | null };
export function hidefyCredentialsFromRow(row: { provider?: string | null; secret_key: string | null; webhook_url: string | null; provider_config?: unknown } | null): HidefyCredentials | null {
  if (!row || row.provider !== "hidefy" || !row.secret_key?.trim()) return null;
  const webhookSecret = String((row.provider_config as any)?.webhook_secret ?? "").trim();
  if (!webhookSecret) return null;
  return { secretKey: row.secret_key.trim(), webhookSecret, webhookUrl: row.webhook_url || null };
}
export async function getHidefyCredentials(client: AdminClient) {
  const { data, error } = await client.from("payment_apis").select("provider,secret_key,webhook_url,provider_config").eq("provider", "hidefy").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Não foi possível ler as credenciais HideFy.");
  return hidefyCredentialsFromRow(data);
}
const hidefyAuth = (c: HidefyCredentials) => ({ Authorization: `Bearer ${c.secretKey}` });

export function hidefyPayload(input: PixInput) {
  const { items, shipping } = totals(input);
  // Com items[] a HideFy deriva o total: amount_cents não é enviado.
  return {
    items: items.map(i => ({ id: i.id, name: i.title, quantity: i.quantity, unit_price_cents: i.unit })),
    ...(shipping > 0 ? { shipping_fee_cents: shipping } : {}),
    external_id: String(input.externalRef).slice(0, 120),
    description: items[0]?.title || `Pedido ${String(input.externalRef).slice(0, 8)}`,
    customer: {
      name: (input.customer.nome || "Cliente").slice(0, 120), email: (input.customer.email ?? "").trim().slice(0, 160),
      phone: digits(input.customer.telefone).slice(0, 30), document: digits(input.customer.documento).slice(0, 20),
    },
    expires_in_sec: 1800,
  };
}
export async function createHidefyCharge(creds: HidefyCredentials, input: PixInput) {
  const body = hidefyPayload(input);
  const { total } = totals(input);
  const mode = creds.secretKey.startsWith("sk_live_") ? "live" : "test";
  const raw: any = await call(`${providerBases.hidefy}/charges`, {
    method: "POST", headers: { ...hidefyAuth(creds), "Idempotency-Key": `${mode}-pedido-${input.externalRef}-${total}` }, body,
  });
  if (raw?.status === "failed") throw new PixProviderRequestError(422, "acquirer_unavailable");
  const id = typeof raw?.id === "string" ? raw.id : "";
  const code = pickString(raw?.pix, ["code"]);
  if (!id || !code) throw new PixProviderResponseError("missing_pix");
  if (Number(raw?.amount_cents) && Number(raw.amount_cents) !== total) throw new PixProviderResponseError("invalid_response");
  return { chargeId: id, qrcode: code, expiresAt: typeof raw?.expires_at === "string" ? raw.expires_at : null, webhookToken: null };
}
export async function findHidefyCharge(creds: HidefyCredentials, id: string) {
  const raw: any = await call(`${providerBases.hidefy}/charges/${encodeURIComponent(id)}`, { method: "GET", headers: hidefyAuth(creds) });
  if (!raw || raw.id !== id) throw new PixProviderResponseError("invalid_response");
  const status = String(raw.status ?? "").toLowerCase();
  return { status, paid: status === "paid" && String(raw.currency ?? "BRL").toUpperCase() === "BRL", amount: Number(raw.amount_cents ?? 0) / 100 };
}
export async function testHidefyConnection(creds: HidefyCredentials) {
  await call(`${providerBases.hidefy}/charges?limit=1`, { method: "GET", headers: hidefyAuth(creds) });
  return { ok: true, mensagem: creds.secretKey.startsWith("sk_live_") ? "Conexão HideFy aprovada (produção)." : "Conexão HideFy aprovada, mas a chave é de TESTE (sk_test_): Pix de teste não recebe dinheiro." };
}

/** Valida X-HideFy-Signature (t=..,v1=..) sobre o corpo cru, tempo constante, tolerância 300 s. */
export async function verifyHidefySignature(secret: string, header: string | null, raw: string, nowSec = Date.now() / 1000) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(",").map(p => { const i = p.indexOf("="); return [p.slice(0, i).trim(), p.slice(i + 1).trim()]; }));
  const t = Number(parts["t"]); const v1 = parts["v1"];
  if (!t || !v1 || Math.abs(nowSec - t) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${raw}`)));
  const expected = Array.from(sig, n => n.toString(16).padStart(2, "0")).join("");
  if (expected.length !== v1.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ v1.charCodeAt(i);
  return diff === 0;
}
