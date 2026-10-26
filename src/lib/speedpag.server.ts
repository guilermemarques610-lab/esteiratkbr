import { requirePaymentCustomer } from "./payment-customer";
/**
 * Integração com a API de pagamentos SpeedPag (Pix).
 * Docs: https://app.speedpag.com.br/docs/intro/first-steps
 *
 * - Base: https://api.speedpag.com.br/v1
 * - Autenticação: HTTP Basic (chave pública = usuário, chave secreta = senha)
 * - Todos os valores são inteiros em centavos
 *
 * Este arquivo é server-only: as chaves nunca chegam ao navegador.
 */

const DEFAULT_BASE = "https://api.speedpag.com.br/v1";

export class SpeedpagRequestError extends Error {
  constructor(public readonly status: number) {
    super(`Speed Pag HTTP ${status}`);
  }
}
export class SpeedpagResponseError extends Error {
  constructor(public readonly category: "transport" | "invalid_response" | "missing_pix") {
    super("A Speed Pag não confirmou um código Pix utilizável.");
  }
}

export type SpeedpagCredentials = {
  id: string;
  name: string;
  baseUrl: string;
  publicKey: string;
  secretKey: string;
  environment: string;
  webhookUrl: string | null;
};

type AdminClient = Awaited<
  typeof import("@/integrations/supabase/client.server")
>["supabaseAdmin"];

export function speedpagCredentialsFromRow(data: {
  id: string; name: string; api_url: string | null; public_key: string | null;
  secret_key: string | null; environment: string; webhook_url: string | null; provider?: string;
} | null): SpeedpagCredentials | null {
  if (data?.provider && data.provider !== "speedpag") return null;
  if (!data?.public_key || !data.secret_key) return null;
  return {
    id: data.id, name: data.name,
    baseUrl: (data.api_url || DEFAULT_BASE).replace(/\/+$/, ""),
    publicKey: data.public_key.trim(), secretKey: data.secret_key.trim(),
    environment: data.environment ?? "producao", webhookUrl: data.webhook_url || null,
  };
}

/** Busca as chaves da SpeedPag cadastradas no painel (por padrão só se estiver ativa). */
export async function getSpeedpagCredentials(
  supabaseAdmin: AdminClient,
  options: { onlyEnabled?: boolean } = {},
): Promise<SpeedpagCredentials | null> {
  const onlyEnabled = options.onlyEnabled !== false;
  let query = supabaseAdmin
    .from("payment_apis")
    .select("id, name, provider, environment, api_url, public_key, secret_key, webhook_url, enabled")
    .eq("provider", "speedpag");
  if (onlyEnabled) query = query.eq("enabled", true);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error("Não foi possível ler as credenciais Speed Pag. Nenhuma cobrança foi enviada.");
  return speedpagCredentialsFromRow(data);
}

function authHeader(creds: SpeedpagCredentials) {
  const raw = `${creds.publicKey}:${creds.secretKey}`;
  const encoded =
    typeof btoa === "function"
      ? btoa(raw)
      : Buffer.from(raw, "utf-8").toString("base64");
  return `Basic ${encoded}`;
}

async function request(
  creds: SpeedpagCredentials,
  path: string,
  init: { method: string; body?: unknown },
) {
  let response: Response;
  try { response = await fetch(`${creds.baseUrl}${path}`, {
    signal: AbortSignal.timeout(20000),
    redirect: "manual",
    method: init.method,
    headers: {
      Authorization: authHeader(creds),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  }); } catch { throw new SpeedpagResponseError("transport"); }
  if (!response.ok) throw new SpeedpagRequestError(response.status);
  let text: string;
  try { text = await response.text(); } catch { throw new SpeedpagResponseError("transport"); }
  let payload: any = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    throw new SpeedpagResponseError("invalid_response");
  }
  return payload;
}

export type PixChargeItem = { title: string; quantity: number; price: number };

export type PixChargeInput = {
  amount: number; // em reais
  items: PixChargeItem[];
  customer: {
    nome?: string;
    email?: string;
    telefone?: string;
    documento?: string;
    cep?: string;
    endereco?: string;
    numero?: string;
    complemento?: string;
    bairro?: string;
    cidade?: string;
    estado?: string;
  };
  shippingFee?: number; // em reais
  postbackUrl?: string | null;
  externalRef?: string | null;
  ip?: string | null;
  expiresInMinutes?: number;
};

export type PixChargeResult = {
  chargeId: string;
  qrcode: string;
  expiresAt: string | null;
  status: string;
};

const cents = (value: number) => Math.max(0, Math.round(Number(value) * 100));
const digits = (value?: string) => (value ?? "").replace(/\D/g, "");

/** Cria uma cobrança Pix real na SpeedPag e devolve o copia e cola. */
export async function createPixCharge(
  creds: SpeedpagCredentials,
  input: PixChargeInput,
): Promise<PixChargeResult> {
  requirePaymentCustomer({ email: input.customer.email ?? "", documento: input.customer.documento ?? "" });
  const doc = digits(input.customer.documento);
  const items = input.items.map((item) => ({
    title: item.title.slice(0, 120),
    quantity: Math.max(1, Math.round(item.quantity)),
    unitPrice: cents(item.price),
    tangible: true,
  }));

  const body: Record<string, unknown> = {
    amount: cents(input.amount),
    paymentMethod: "pix",
    pix: { expiresInDays: 1 },
    items,
    customer: {
      name: (input.customer.nome || "Cliente").slice(0, 120),
      email: (input.customer.email ?? "").trim().slice(0, 160),
      phone: digits(input.customer.telefone),
      ...(doc ? {
        document: {
          number: doc,
          type: doc.length > 11 ? "cnpj" : "cpf",
        },
      } : {}),
    },
    shipping: {
      fee: cents(input.shippingFee ?? 0),
      address: {
        street: input.customer.endereco ?? "",
        streetNumber: input.customer.numero ?? "SN",
        complement: input.customer.complemento ?? "",
        zipCode: digits(input.customer.cep),
        neighborhood: input.customer.bairro ?? "",
        city: input.customer.cidade ?? "",
        state: input.customer.estado ?? "",
        country: "BR",
      },
    },
  };
  if (input.postbackUrl) body['postbackUrl'] = input.postbackUrl;
  if (input.externalRef) body['externalRef'] = input.externalRef;
  if (input.ip) body['ip'] = input.ip;

  const payload = await request(creds, "/transactions", { method: "POST", body });
  const data = payload?.data ?? payload;
  const qrcode = data?.pix?.qrcode;
  const id = data?.id;
  if (typeof qrcode !== "string" || !qrcode.trim() || (typeof id !== "string" && typeof id !== "number") || !String(id).trim()) throw new SpeedpagResponseError("missing_pix");

  return {
    chargeId: String(id),
    qrcode: String(qrcode),
    expiresAt: data?.pix?.expirationDate ? String(data.pix.expirationDate) : null,
    status: String(data?.status ?? "waiting_payment"),
  };
}

const PAID = new Set(["paid", "approved"]);

/** Consulta a cobrança na SpeedPag (fonte da verdade, mesmo com postback). */
export async function findPixCharge(creds: SpeedpagCredentials, chargeId: string) {
  const data = await request(creds, `/transactions/${encodeURIComponent(chargeId)}`, {
    method: "GET",
  });
  const status = String(data?.status ?? data?.data?.status ?? "");
  return {
    status,
    paid: PAID.has(status),
    amount: Number(data?.amount ?? data?.data?.amount ?? 0) / 100,
    raw: data,
  };
}

export { PAID as PAID_STATUSES };

export type SpeedpagAccount = {
  empresa: string;
  documento: string | null;
  pixLiberado: boolean;
  apiBloqueada: boolean;
  ipsPermitidos: string | null;
  saldo: number | null;
  aLiberar: number | null;
};

/** GET /company + GET /balance/available — usado para conferir as chaves. */
export async function fetchAccount(creds: SpeedpagCredentials): Promise<SpeedpagAccount> {
  const company = await request(creds, "/company", { method: "GET" });
  const c = company?.data ?? company;
  let saldo: number | null = null;
  let aLiberar: number | null = null;
  try {
    const balance = await request(creds, "/balance/available", { method: "GET" });
    const b = balance?.data ?? balance;
    saldo = Number(b?.amount ?? 0) / 100;
    aLiberar = Number(b?.waitingFunds ?? 0) / 100;
  } catch {
    saldo = null;
  }
  const aprovada = String(c?.status ?? "").toUpperCase() === "APPROVED";
  const pixLiberado =
    typeof c?.permissions?.isPixAvailable === "boolean"
      ? Boolean(c.permissions.isPixAvailable)
      : aprovada;
  return {
    empresa: String(c?.commercialName ?? c?.legalName ?? "conta Speed Pag"),
    documento: c?.document?.number ? String(c.document.number) : c?.cnpj ? String(c.cnpj) : null,
    pixLiberado,
    apiBloqueada: Boolean(c?.apiBlocked ?? c?.blocked),
    ipsPermitidos: c?.allowedIps ? String(c.allowedIps) : null,
    saldo,
    aLiberar,
  };
}
