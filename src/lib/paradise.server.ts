import { requirePaymentCustomer } from "./payment-customer";
import { providerBases } from "./payment-providers";
import { PixProviderRequestError, PixProviderResponseError, type ProviderCategory } from "./freepay-hidefy.server";

/**
 * Paradise Pags (Pix). Docs: https://multi.paradisepags.com/documentation
 * X-API-Key; valores em centavos. O aviso não é assinado, então o pagamento só
 * é confirmado após consulta autenticada (status + valor).
 */
type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];

export type ParadiseCredentials = { secretKey: string; webhookUrl: string | null; productHashes?: Record<string, string> };
export type ParadiseInput = {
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

export function paradiseCredentialsFromRow(row: {
  provider?: string | null; secret_key: string | null; webhook_url: string | null; provider_config?: unknown;
} | null): ParadiseCredentials | null {
  if (!row || row.provider !== "paradise" || !row.secret_key?.trim()) return null;
  const products = (row.provider_config as any)?.products;
  return { secretKey: row.secret_key.trim(), webhookUrl: row.webhook_url || null,
    productHashes: products && typeof products === "object" ? products : {} };
}

export async function getParadiseCredentials(client: AdminClient) {
  const { data, error } = await client.from("payment_apis")
    .select("provider,secret_key,webhook_url,provider_config").eq("provider", "paradise")
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Não foi possível ler as credenciais Paradise.");
  return paradiseCredentialsFromRow(data);
}

function rejectionCategory(body: unknown, status: number): ProviderCategory {
  if (status === 429) return "rate_limited";
  if (status === 502 || status === 503) return "acquirer_unavailable";
  const raw = body && typeof body === "object" ? (body as any).message ?? (body as any).error : "";
  const message = typeof raw === "string" ? raw.toLowerCase().slice(0, 500) : "";
  if (/(document|cpf|cnpj)/.test(message)) return "invalid_document";
  if (/email|e-mail/.test(message)) return "invalid_email";
  if (/phone|telefone/.test(message)) return "invalid_phone";
  return "provider_failure";
}

async function request(creds: ParadiseCredentials, path: string, init: { method: "GET" | "POST"; body?: unknown }) {
  let response: Response;
  try {
    response = await fetch(`${providerBases.paradise}${path}`, {
      method: init.method,
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
      headers: {
        "X-API-Key": creds.secretKey,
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
    try { body = await response.json(); } catch { /* status basta */ }
    throw new PixProviderRequestError(response.status, rejectionCategory(body, response.status));
  }
  try {
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  } catch {
    throw new PixProviderResponseError("invalid_response");
  }
}

export function paradiseProductHash(id: string | undefined, hashes: Record<string, string> = {}) {
  if (!id) return "";
  const own = (hashes[id] ?? hashes[id.replace(/-\d+$/, "")] ?? "").trim();
  if (own) return own;
  // Sem código próprio, usa o código cadastrado mais comum: pedidos com
  // source=api_externa voltavam 400 da Paradise (ventilador e ar-condicionado).
  const counts = new Map<string, number>();
  for (const value of Object.values(hashes)) {
    const hash = (value ?? "").trim();
    if (hash) counts.set(hash, (counts.get(hash) ?? 0) + 1);
  }
  let best = "";
  for (const [hash, count] of counts) if (count > (counts.get(best) ?? 0)) best = hash;
  return best;
}

export function paradisePayload(input: ParadiseInput, hashes: Record<string, string> = {}) {
  requirePaymentCustomer({ email: input.customer.email ?? "", documento: input.customer.documento ?? "" });
  if (!input.externalRef) throw new Error("Pedido sem identificador.");
  const name = (input.customer.nome ?? "").trim();
  const phone = digits(input.customer.telefone);
  if (!name) throw new Error("Informe o nome completo para gerar o Pix.");
  if (phone.length < 10) throw new Error("Informe um telefone com DDD para gerar o Pix.");
  const total = input.items.reduce((sum, item) => sum + cents(item.price) * Math.max(1, Math.round(item.quantity)), 0)
    + cents(input.shippingFee ?? 0);
  if (total !== cents(input.amount) || total < 100 || total > 300000) throw new Error("Valor do pedido inválido.");
  const c = input.customer;
  const productHash = paradiseProductHash(input.items[0]?.id, hashes);
  const hasAddress = Boolean(c.endereco && c.cidade && c.estado && c.cep);
  return {
    amount: total,
    description: (input.items[0]?.title || `Pedido ${input.externalRef}`).slice(0, 140),
    reference: input.externalRef,
    ...(productHash ? { productHash } : { source: "api_externa" }),
    ...(input.postbackUrl ? { postback_url: input.postbackUrl } : {}),
    customer: {
      name: name.slice(0, 160),
      email: (c.email ?? "").trim().slice(0, 160),
      phone: phone.slice(0, 20),
      document: digits(c.documento).slice(0, 14),
    },
    ...(hasAddress ? { address: {
      street: (c.endereco ?? "").slice(0, 160), number: (c.numero || "S/N").slice(0, 20),
      complement: (c.complemento ?? "").slice(0, 120), neighborhood: (c.bairro ?? "").slice(0, 120),
      city: (c.cidade ?? "").slice(0, 120), state: (c.estado ?? "").slice(0, 2).toUpperCase(), zipcode: digits(c.cep),
    } } : {}),
  };
}

export async function createParadiseCharge(creds: ParadiseCredentials, input: ParadiseInput) {
  const body = paradisePayload(input, creds.productHashes);
  const raw: any = await request(creds, "/api/v1/transaction", { method: "POST", body });
  const id = raw?.transaction_id != null ? String(raw.transaction_id).trim() : "";
  const code = typeof raw?.qr_code === "string" ? raw.qr_code.trim() : "";
  if (raw?.status && String(raw.status).toLowerCase() !== "success") throw new PixProviderRequestError(422, "provider_failure");
  if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id) || !code) throw new PixProviderResponseError("missing_pix");
  if (raw?.amount != null && Math.round(Number(raw.amount)) !== cents(input.amount)) throw new PixProviderResponseError("invalid_response");
  return {
    chargeId: id,
    qrcode: code,
    expiresAt: typeof raw?.expires_at === "string" ? raw.expires_at : null,
    webhookToken: null,
  };
}

/**
 * Confirma pela referência única que a tentativa não criou cobrança.
 * Qualquer resposta não vazia ou inválida mantém a tentativa parada, sem rodízio.
 */
export async function paradiseReferenceHasNoCharge(creds: ParadiseCredentials, reference: string) {
  const raw: unknown = await request(creds, `/api/v1/query?action=list_transactions&external_id=${encodeURIComponent(reference)}`, { method: "GET" });
  if (!Array.isArray(raw)) throw new PixProviderResponseError("invalid_response");
  return raw.length === 0;
}

export async function findParadiseCharge(creds: ParadiseCredentials, id: string) {
  const raw: any = await request(creds, `/api/v1/query?action=get_transaction&id=${encodeURIComponent(id)}`, { method: "GET" });
  if (!raw || typeof raw !== "object" || raw.status == null) throw new PixProviderResponseError("invalid_response");
  const status = String(raw.status).toLowerCase();
  // amount vem em centavos; o restante do sistema compara em reais.
  return { status, paid: status === "approved", amount: Number(raw.amount ?? 0) / 100 };
}

export async function testParadiseConnection(creds: ParadiseCredentials) {
  await request(creds, "/api/v1/seller", { method: "GET" });
  return { ok: true, mensagem: "Conexão Paradise aprovada. A emissão do Pix será confirmada no primeiro pedido." };
}
