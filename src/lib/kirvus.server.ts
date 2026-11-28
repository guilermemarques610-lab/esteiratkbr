import { requirePaymentCustomer } from "./payment-customer";
import { providerBases } from "./payment-providers";
import { GATEWAY_ITEM_NAME } from "./gateway-identity";
/**
 * Kirvus Pay (Pix). Docs: https://app.kirvuspay.com.br/docs/v1
 * - Base: https://app.kirvuspay.com.br/api/v1
 * - Autenticação: headers x-public-key / x-secret-key
 * - Valores em reais; amount = soma(produtos) + frete
 * - Consultas repetidas são bloqueadas: o status chega por aviso (callbackUrl).
 * Server-only: as chaves nunca chegam ao navegador.
 */
type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];

export class KirvusRequestError extends Error {
  constructor(public readonly status: number, public readonly category: KirvusRejection = "provider_failure") { super(`Kirvus HTTP ${status}`); }
}
type KirvusRejection = "provider_failure" | "invalid_document" | "invalid_email" | "invalid_phone" | "invalid_callback" | "webhook_limit" | "account_unavailable";
/** Inspect in memory only: never retain provider text, which may echo private input. */
export function kirvusRejection(body: unknown): KirvusRejection {
  if (!body || typeof body !== "object") return "provider_failure";
  const value = body as Record<string, unknown>;
  const fields = value['errors'];
  if (fields && typeof fields === "object" && !Array.isArray(fields)) {
    const keys = Object.keys(fields);
    if (keys.some(key => /^(client\.)?(document|cpf|cnpj)$/.test(key))) return "invalid_document";
    if (keys.some(key => /^(client\.)?email$/.test(key))) return "invalid_email";
    if (keys.some(key => /^(client\.)?phone$/.test(key))) return "invalid_phone";
    if (keys.includes("callbackUrl")) return "invalid_callback";
  }
  const message = typeof value['message'] === "string" ? value['message'].toLowerCase() : "";
  if (/(cpf|cnpj|document).*(inv[aá]lid|invalid)/.test(message)) return "invalid_document";
  if (/email.*(inv[aá]lid|invalid)/.test(message)) return "invalid_email";
  if (/(phone|telefone).*(inv[aá]lid|invalid)/.test(message)) return "invalid_phone";
  if (/m[aá]ximo.*webhook|webhook.*(limit|m[aá]ximo)/.test(message)) return "webhook_limit";
  if (/callback.*(inv[aá]lid|invalid)/.test(message)) return "invalid_callback";
  if (/(conta|account).*(bloquead|blocked|suspend|inativ|inactive)/.test(message)) return "account_unavailable";
  return "provider_failure";
}
/** Redacted rejection summary: field names and message with emails/digits masked, never input values. */
export function kirvusRejectionDiagnostic(body: unknown) {
  if (!body || typeof body !== "object") return { keys: [], message: "" };
  const value = body as Record<string, unknown>;
  const mask = (s: unknown) => typeof s === "string" ? s.replace(/\S+@\S+/g, "[email]").replace(/\d/g, "#").slice(0, 200) : "";
  const errors = value['errors'];
  const fields = errors && typeof errors === "object"
    ? Array.isArray(errors) ? errors.map((e: any) => mask(e?.field ?? e?.path ?? e?.message)) : Object.entries(errors).map(([k, v]) => `${k}: ${mask(Array.isArray(v) ? v[0] : v)}`)
    : [];
  return { keys: Object.keys(value).slice(0, 10), message: mask(value['message'] ?? value['error']), fields: fields.slice(0, 10) };
}
export class KirvusResponseError extends Error {
  constructor(public readonly category: "transport" | "invalid_response" | "missing_pix") {
    super("A Kirvus não confirmou um código Pix utilizável.");
  }
}

/** Korvex (https://api.korvexgateway.com/v1/docs) usa o mesmo contrato da Kirvus; muda só a base e as chaves. */
export type KirvusFamily = "kirvus" | "korvex";
export type KirvusCredentials = { publicKey: string; secretKey: string; webhookUrl: string | null; provider?: KirvusFamily };

export function kirvusCredentialsFromRow(data: {
  provider?: string | null; public_key: string | null; secret_key: string | null; webhook_url: string | null;
} | null, provider: KirvusFamily = "kirvus"): KirvusCredentials | null {
  if (!data || data.provider !== provider) return null;
  const env = provider === "korvex" ? "KORVEX" : "KIRVUS";
  const publicKey = data.public_key?.trim() || process.env[`${env}_PUBLIC_KEY`]?.trim();
  const secretKey = data.secret_key?.trim() || process.env[`${env}_SECRET_KEY`]?.trim();
  if (!publicKey || !secretKey) return null;
  return { publicKey, secretKey, webhookUrl: data.webhook_url || null, provider };
}

export async function getKirvusCredentials(client: AdminClient, onlyEnabled = true, provider: KirvusFamily = "kirvus") {
  let query = client.from("payment_apis").select("provider,public_key,secret_key,webhook_url").eq("provider", provider);
  if (onlyEnabled) query = query.eq("enabled", true);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Não foi possível ler as credenciais da plataforma. Nenhuma cobrança foi enviada.");
  return kirvusCredentialsFromRow(data, provider);
}

async function request(creds: KirvusCredentials, path: string, init: { method: "GET" | "POST"; body?: unknown }) {
  let response: Response;
  try {
    response = await fetch(`${providerBases[creds.provider ?? "kirvus"]}${path}`, {
      method: init.method, redirect: "manual", signal: AbortSignal.timeout(20000),
      headers: { "x-public-key": creds.publicKey, "x-secret-key": creds.secretKey, "Content-Type": "application/json", Accept: "application/json" },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    });
  } catch { throw new KirvusResponseError("transport"); }
  if (!response.ok) {
    let category: KirvusRejection = "provider_failure";
    try {
      const body = await response.json();
      category = kirvusRejection(body);
      console.warn("Kirvus rejection detail", kirvusRejectionDiagnostic(body));
    } catch { /* preserve HTTP status even without JSON */ }
    throw new KirvusRequestError(response.status, category);
  }
  let text: string;
  try { text = await response.text(); } catch { throw new KirvusResponseError("transport"); }
  try { return text ? JSON.parse(text) : null; } catch { throw new KirvusResponseError("invalid_response"); }
}

export type KirvusInput = {
  amount: number;
  items: { id: string; title: string; price: number; quantity: number }[];
  shippingFee?: number;
  customer: { nome?: string; email?: string; telefone?: string; documento?: string };
  externalRef?: string | null;
  postbackUrl?: string | null;
};

const cents = (v: number) => Math.round(Number(v) * 100);
const digits = (v?: string) => (v ?? "").replace(/\D/g, "");

/** Monta o corpo de POST /gateway/pix/receive conferindo que amount = produtos + frete. */
export function kirvusPayload(input: KirvusInput) {
  requirePaymentCustomer({ email: input.customer.email ?? "", documento: input.customer.documento ?? "" });
  if (!input.externalRef) throw new Error("Pedido sem identificador.");
  const products = input.items.map((item) => ({
    id: item.id.slice(0, 80), name: item.title.slice(0, 120),
    quantity: Math.max(1, Math.round(item.quantity)), price: cents(item.price) / 100, physical: true,
  }));
  const shipping = cents(input.shippingFee ?? 0);
  const total = products.reduce((acc, p) => acc + cents(p.price) * p.quantity, 0) + shipping;
  if (total !== cents(input.amount) || total <= 0) throw new Error("Valor do pedido inválido.");
  return {
    identifier: input.externalRef,
    amount: total / 100,
    ...(shipping > 0 ? { shippingFee: shipping / 100 } : {}),
    client: {
      name: (input.customer.nome || "Cliente").slice(0, 120),
      email: (input.customer.email ?? "").trim().slice(0, 160),
      phone: digits(input.customer.telefone),
      document: digits(input.customer.documento),
    },
    products,
    metadata: { provider: GATEWAY_ITEM_NAME, orderId: input.externalRef },
    ...(input.postbackUrl ? { callbackUrl: input.postbackUrl } : {}),
  };
}

const FAILED = new Set(["FAILED", "REJECTED", "CANCELED"]);

/** Paid orders must still reconcile subsequent refunds and lost disputes. */
export function shouldCheckKirvusNotification(orderStatus: string, event: string) {
  return orderStatus !== "pago" || ["TRANSACTION_REFUNDED", "TRANSACTION_CHARGED_BACK"].includes(event.toUpperCase());
}

export async function createKirvusCharge(creds: KirvusCredentials, input: KirvusInput) {
  let payload: any;
  try {
    payload = await request(creds, "/gateway/pix/receive", { method: "POST", body: kirvusPayload(input) });
  } catch (error) {
    // A confirmed 400 for the account's webhook limit created no charge; resend once without callbackUrl.
    if (!(error instanceof KirvusRequestError && error.category === "webhook_limit" && input.postbackUrl)) throw error;
    payload = await request(creds, "/gateway/pix/receive", { method: "POST", body: kirvusPayload({ ...input, postbackUrl: null }) });
  }
  const id = payload?.transactionId;
  const code = payload?.pix?.code;
  if (FAILED.has(String(payload?.status ?? "").toUpperCase())) throw new KirvusResponseError("missing_pix");
  if (typeof id !== "string" || !id.trim() || typeof code !== "string" || !code.trim()) throw new KirvusResponseError("missing_pix");
  return {
    chargeId: id, qrcode: code,
    expiresAt: typeof payload?.pix?.expiresAt === "string" ? payload.pix.expiresAt : null,
    webhookToken: typeof payload?.webhookToken === "string" && payload.webhookToken ? payload.webhookToken : null,
  };
}

/** Uma consulta pontual (reconciliação). Não use em laço: a Kirvus bloqueia polling. */
export async function findKirvusCharge(creds: KirvusCredentials, transactionId: string) {
  const raw: any = await request(creds, `/gateway/transactions?id=${encodeURIComponent(transactionId)}`, { method: "GET" });
  const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [raw?.data ?? raw];
  const tx = list.find((t: any) => t?.id === transactionId) ?? null;
  if (!tx) throw new KirvusResponseError("invalid_response");
  const status = String(tx.status ?? "").toUpperCase();
  const currency = String(tx.currency ?? "BRL").toUpperCase();
  return {
    status, paid: status === "COMPLETED" && currency === "BRL",
    amount: Number(tx.chargeAmount ?? tx.amount ?? 0),
  };
}

export async function testKirvusConnection(creds: KirvusCredentials) {
  await request(creds, "/gateway/producer/credentials", { method: "GET" });
  return { ok: true, mensagem: `Conexão ${creds.provider === "korvex" ? "Korvex" : "Kirvus"} aprovada. A emissão do Pix será confirmada no primeiro pedido.` };
}

/** Comparação em tempo constante do token de aviso. */
export function sameToken(expected: string, received: unknown) {
  if (typeof received !== "string" || !expected || received.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ received.charCodeAt(i);
  return diff === 0;
}
