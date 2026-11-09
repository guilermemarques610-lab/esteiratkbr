import { requirePaymentCustomer } from "./payment-customer";
import { providerBases } from "./payment-providers";
import { PixProviderRequestError, PixProviderResponseError, type ProviderCategory } from "./freepay-hidefy.server";

/**
 * LulaPay (Pix). Docs: https://www.lulapay.app/docs.php
 * Bearer gwk_; valores em reais; aviso com HMAC-SHA256 do corpo cru usando o mesmo token.
 * Server-only: o token nunca chega ao navegador e redirects nunca são seguidos com credenciais.
 */
type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];

export type LulapayCredentials = { secretKey: string; webhookUrl: string | null };
export type LulapayInput = {
  amount: number;
  items: { id: string; title: string; price: number; quantity: number }[];
  shippingFee?: number;
  customer: {
    nome?: string; email?: string; telefone?: string; documento?: string;
    cep?: string; endereco?: string; numero?: string; complemento?: string;
    bairro?: string; cidade?: string; estado?: string;
  };
  externalRef?: string | null;
  postbackUrl?: string | null;
};

const cents = (value: number) => Math.round(Number(value) * 100);
const digits = (value?: string) => (value ?? "").replace(/\D/g, "");

export function lulapayCredentialsFromRow(row: {
  provider?: string | null; secret_key: string | null; webhook_url: string | null;
} | null): LulapayCredentials | null {
  if (!row || row.provider !== "lulapay" || !row.secret_key?.trim()) return null;
  return { secretKey: row.secret_key.trim(), webhookUrl: row.webhook_url || null };
}

export async function getLulapayCredentials(client: AdminClient) {
  const { data, error } = await client.from("payment_apis")
    .select("provider,secret_key,webhook_url").eq("provider", "lulapay")
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Não foi possível ler as credenciais LulaPay.");
  return lulapayCredentialsFromRow(data);
}

function rejectionCategory(body: unknown, status: number): ProviderCategory {
  if (status === 429) return "rate_limited";
  if (status === 502 || status === 503) return "acquirer_unavailable";
  if (status === 409) return "amount_mismatch";
  const message = body && typeof body === "object" && typeof (body as any).error === "string"
    ? (body as any).error.toLowerCase().slice(0, 500) : "";
  if (/(document|cpf|cnpj)/.test(message)) return "invalid_document";
  if (/email|e-mail/.test(message)) return "invalid_email";
  if (/phone|telefone/.test(message)) return "invalid_phone";
  return "provider_failure";
}

async function request(creds: LulapayCredentials, path: string, init: { method: "GET" | "POST"; body?: unknown }) {
  let response: Response;
  try {
    response = await fetch(`${providerBases.lulapay}${path}`, {
      method: init.method,
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
      headers: {
        Authorization: `Bearer ${creds.secretKey}`,
        Accept: "application/json",
        ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    });
  } catch {
    throw new PixProviderResponseError("transport");
  }
  if (!response.ok) {
    let body: unknown = null;
    try { body = await response.json(); } catch { /* HTTP status is enough */ }
    throw new PixProviderRequestError(response.status, rejectionCategory(body, response.status));
  }
  try {
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  } catch {
    throw new PixProviderResponseError("invalid_response");
  }
}

export function lulapayPayload(input: LulapayInput) {
  requirePaymentCustomer({ email: input.customer.email ?? "", documento: input.customer.documento ?? "" });
  if (!input.externalRef) throw new Error("Pedido sem identificador.");
  const name = (input.customer.nome ?? "").trim();
  const phone = digits(input.customer.telefone);
  if (!name) throw new Error("Informe o nome completo para gerar o Pix.");
  if (phone.length < 10) throw new Error("Informe um telefone com DDD para gerar o Pix.");
  const total = input.items.reduce((sum, item) => sum + cents(item.price) * Math.max(1, Math.round(item.quantity)), 0)
    + cents(input.shippingFee ?? 0);
  if (total !== cents(input.amount) || total < 100 || total > 300000) throw new Error("Valor do pedido inválido.");
  const address = [
    [input.customer.endereco, input.customer.numero].filter(Boolean).join(", "),
    input.customer.complemento,
    input.customer.bairro,
    [input.customer.cidade, input.customer.estado].filter(Boolean).join("/"),
    input.customer.cep ? `CEP ${digits(input.customer.cep)}` : "",
  ].filter(Boolean).join(", ").slice(0, 300);
  return {
    amount: total / 100,
    description: (input.items[0]?.title || `Pedido ${input.externalRef}`).slice(0, 140),
    external_id: input.externalRef,
    customer_name: name.slice(0, 160),
    customer_email: (input.customer.email ?? "").trim().slice(0, 160),
    customer_phone: phone.slice(0, 20),
    customer_document: digits(input.customer.documento).slice(0, 14),
    ...(address ? { customer_address: address } : {}),
    ...(input.postbackUrl ? { webhook_url: input.postbackUrl } : {}),
    payment_method: "pix",
  };
}

export async function createLulapayCharge(creds: LulapayCredentials, input: LulapayInput) {
  const body = lulapayPayload(input);
  const raw: any = await request(creds, "/api/v1/cobranca.php", { method: "POST", body });
  const charge = raw?.data ?? raw;
  const id = typeof charge?.id === "string" ? charge.id.trim() : "";
  const code = typeof charge?.pix_code === "string" ? charge.pix_code.trim() : "";
  const status = String(charge?.status ?? "pending").toLowerCase();
  if (["canceled", "refunded", "failed", "rejected"].includes(status)) {
    throw new PixProviderRequestError(422, "provider_failure");
  }
  if (!id || !code) throw new PixProviderResponseError("missing_pix");
  if (cents(Number(charge?.amount)) !== cents(input.amount)) throw new PixProviderResponseError("invalid_response");
  return {
    chargeId: id,
    qrcode: code,
    expiresAt: typeof charge?.expires_at === "string" ? charge.expires_at : null,
    webhookToken: null,
  };
}

export async function findLulapayCharge(creds: LulapayCredentials, id: string) {
  const raw: any = await request(creds, `/api/v1/cobranca.php?id=${encodeURIComponent(id)}`, { method: "GET" });
  const charge = raw?.data ?? raw;
  if (!charge || charge.id !== id) throw new PixProviderResponseError("invalid_response");
  const status = String(charge.status ?? "").toLowerCase();
  const currency = String(charge.currency ?? "BRL").toUpperCase();
  return { status, paid: status === "paid" && currency === "BRL", amount: Number(charge.amount ?? 0) };
}

export async function testLulapayConnection(creds: LulapayCredentials) {
  await request(creds, "/api/v1/conta.php", { method: "GET" });
  return { ok: true, mensagem: "Conexão LulaPay aprovada. A emissão do Pix será confirmada no primeiro pedido." };
}

/** Responde ao aviso imediatamente quando o host oferece extensão de vida da requisição. */
export async function acknowledgeLulapayWebhook(request: Request, confirmation: Promise<Response>) {
  const safeConfirmation = confirmation.catch(() => new Response("erro ao conferir", { status: 502 }));
  const waitUntil = (request as Request & { waitUntil?: (promise: Promise<unknown>) => void }).waitUntil;
  if (typeof waitUntil === "function") {
    try {
      waitUntil.call(request, safeConfirmation);
      return new Response("ok");
    } catch { /* Sem extensão, aguarda para nunca abandonar a confirmação. */ }
  }
  return safeConfirmation;
}

/** Confere X-Lulapay-Signature: sha256=<HMAC-SHA256 do corpo cru>, em tempo constante. */
export async function verifyLulapaySignature(secret: string, header: string | null, raw: string) {
  const received = header?.startsWith("sha256=") ? header.slice(7).toLowerCase() : "";
  if (!secret || !/^[a-f0-9]{64}$/.test(received)) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw));
  const expected = Array.from(new Uint8Array(signature), n => n.toString(16).padStart(2, "0")).join("");
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ received.charCodeAt(i);
  return diff === 0;
}
