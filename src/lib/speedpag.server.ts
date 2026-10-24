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
  const { data } = await query
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data?.public_key || !data?.secret_key) return null;
  return {
    id: String(data.id),
    name: String(data.name),
    baseUrl: (data.api_url ? String(data.api_url) : DEFAULT_BASE).replace(/\/+$/, ""),
    publicKey: String(data.public_key),
    secretKey: String(data.secret_key),
    environment: String(data.environment ?? "producao"),
    webhookUrl: data.webhook_url ? String(data.webhook_url) : null,
  };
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
  const response = await fetch(`${creds.baseUrl}${path}`, {
    signal: AbortSignal.timeout(20000),
    method: init.method,
    headers: {
      Authorization: authHeader(creds),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  const text = await response.text();
  let payload: any = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = { message: text };
  }
  if (!response.ok) {
    const message =
      payload?.message ??
      payload?.error ??
      (Array.isArray(payload?.errors) ? payload.errors.join(", ") : null) ??
      `SpeedPag respondeu ${response.status}`;
    throw new SpeedpagRequestError(response.status);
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

/** CPF de contingência com dígitos válidos, usado quando o cliente não informa o documento. */
function fallbackCpf(seed: string): string {
  let h = 7;
  for (const ch of seed || "pedido") h = (h * 31 + ch.charCodeAt(0)) % 1000000007;
  const base: number[] = [];
  for (let i = 0; i < 9; i++) {
    h = (h * 1103515245 + 12345) % 2147483647;
    base.push(h % 10);
  }
  if (base.every((d) => d === base[0])) base[0] = ((base[0] ?? 0) + 1) % 10;
  const dv = (arr: number[]) => {
    const sum = arr.reduce((acc, d, i) => acc + d * (arr.length + 1 - i), 0);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  const d1 = dv(base);
  const d2 = dv([...base, d1]);
  return [...base, d1, d2].join("");
}


/** Cria uma cobrança Pix real na SpeedPag e devolve o copia e cola. */
export async function createPixCharge(
  creds: SpeedpagCredentials,
  input: PixChargeInput,
): Promise<PixChargeResult> {
  const doc = digits(input.customer.documento) || fallbackCpf(input.externalRef ?? input.customer.telefone ?? "");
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
      email: (input.customer.email || "cliente@example.com").slice(0, 160),
      phone: digits(input.customer.telefone) || "11999999999",
      document: {
        number: doc || "00000000000",
        type: doc.length > 11 ? "cnpj" : "cpf",
      },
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

  const data = await request(creds, "/transactions", { method: "POST", body });
  const qrcode = data?.pix?.qrcode ?? data?.data?.pix?.qrcode;
  const id = data?.id ?? data?.data?.id;
  if (!qrcode || !id) throw new Error("A SpeedPag não devolveu o código Pix.");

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
