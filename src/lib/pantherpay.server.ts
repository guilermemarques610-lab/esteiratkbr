import { z } from "zod";
import { requirePaymentCustomer } from "./payment-customer";
import { providerBases } from "./payment-providers";
import { GATEWAY_ITEM_NAME } from "./gateway-identity";
import { PixProviderRequestError, PixProviderResponseError, randomToken, type ProviderCategory } from "./freepay-hidefy.server";

type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
export type PantherpayCredentials = { publicKey: string; secretKey: string; webhookUrl: string | null };
export type PantherpayInput = {
  amount: number; shippingFee: number;
  items: { id: string; title: string; price: number; quantity: number }[];
  customer: Record<string, string>;
  externalRef?: string | null; postbackUrl?: string | null;
};
export function pantherpayCredentialsFromRow(row: { provider?: string | null; public_key: string | null; secret_key: string | null; webhook_url: string | null } | null): PantherpayCredentials | null {
  if (row?.provider !== "pantherpay" || !row.public_key?.trim() || !row.secret_key?.trim()) return null;
  return { publicKey: row.public_key.trim(), secretKey: row.secret_key.trim(), webhookUrl: row.webhook_url || null };
}
export async function getPantherpayCredentials(client: AdminClient) {
  const { data, error } = await client.from("payment_apis").select("provider,public_key,secret_key,webhook_url").eq("provider", "pantherpay").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Não foi possível ler as credenciais PantherPay.");
  return pantherpayCredentialsFromRow(data);
}
const digits = (value: string | undefined) => (value ?? "").replace(/\D/g, "");
const cents = (value: number) => Math.round(value * 100);
const addressSchema = z.object({
  street: z.string().trim().min(1).max(160), streetNumber: z.string().trim().min(1).max(30),
  neighborhood: z.string().trim().min(1).max(120), city: z.string().trim().min(1).max(120),
  state: z.string().regex(/^[A-Z]{2}$/), zipCode: z.string().regex(/^\d{8}$/),
  country: z.literal("BR"), complement: z.string().max(120),
});
export function pantherpayPayload(input: PantherpayInput) {
  requirePaymentCustomer(input.customer);
  if (!input.externalRef) throw new Error("Pedido sem identificador.");
  const shipping = cents(input.shippingFee);
  const total = cents(input.amount);
  const items = input.items.map(item => ({ title: GATEWAY_ITEM_NAME, unitPrice: cents(item.price), quantity: item.quantity, tangible: true, externalRef: item.id }));
  if (!Number.isSafeInteger(total) || total <= 0 || !Number.isSafeInteger(shipping) || shipping < 0 || !items.length ||
    items.some(item => !Number.isSafeInteger(item.unitPrice) || item.unitPrice <= 0 || !Number.isSafeInteger(item.quantity) || item.quantity < 1) ||
    items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) + shipping !== total) throw new Error("Valor do pedido inválido.");
  const c = input.customer;
  const name = (c['nome'] ?? "").trim();
  if (!name) throw new Error("Informe o nome do comprador.");
  const document = digits(c['documento'] || c['cpf']);
  const address = addressSchema.safeParse({ street: c['endereco'], streetNumber: c['numero'], neighborhood: c['bairro'], city: c['cidade'], state: (c['estado'] ?? "").toUpperCase(), zipCode: digits(c['cep']), country: "BR", complement: c['complemento'] ?? "" });
  if (!address.success) throw new Error("Confira o endereço completo para gerar o Pix.");
  return {
    amount: total, currency: "BRL", paymentMethod: "pix", pix: { expiresInDays: 1 }, items,
    customer: { name: name.slice(0, 120), email: (c['email'] ?? "").trim(), phone: digits(c['telefone']), document: { type: document.length === 14 ? "cnpj" : "cpf", number: document } },
    shipping: { fee: shipping, address: address.data }, externalRef: input.externalRef,
    metadata: JSON.stringify({ provider_name: GATEWAY_ITEM_NAME, order_id: input.externalRef }),
    ...(input.postbackUrl ? { postbackUrl: input.postbackUrl } : {}),
  };
}
function failureCategory(body: unknown, status: number): ProviderCategory {
  if (status === 429) return "rate_limited";
  // Only allowlisted categories leave this adapter, never raw provider/customer data.
  const text = JSON.stringify(body ?? "").slice(0, 4000).toLowerCase();
  if (/(document|cpf|cnpj)/.test(text)) return "invalid_document";
  if (/email/.test(text)) return "invalid_email";
  if (/(phone|telefone)/.test(text)) return "invalid_phone";
  if (/(amount|unitprice|shipping\.fee)/.test(text)) return "amount_mismatch";
  return "provider_failure";
}
async function call(creds: PantherpayCredentials, path: string, body?: unknown): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${providerBases.pantherpay}${path}`, {
      method: body === undefined ? "GET" : "POST", redirect: "manual", signal: AbortSignal.timeout(20_000),
      headers: { Authorization: `Basic ${btoa(`${creds.publicKey}:${creds.secretKey}`)}`, Accept: "application/json", ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch { throw new PixProviderResponseError("transport"); }
  if (response.status === 408) throw new PixProviderResponseError("transport");
  if (!response.ok) {
    let error: unknown;
    try { error = await response.json(); } catch { error = null; }
    throw new PixProviderRequestError(response.status, failureCategory(error, response.status));
  }
  try { return await response.json(); } catch { throw new PixProviderResponseError("invalid_response"); }
}
const transactionSchema = z.object({
  id: z.number().int().positive().safe(), amount: z.number().int().positive().safe(),
  currency: z.literal("BRL"), paymentMethod: z.literal("pix"),
  status: z.enum(["processing", "waiting_payment", "approved", "refused", "in_protest", "pre_chargeback", "refunded", "paid", "cancelled", "chargeback"]),
  paidAmount: z.number().int().nonnegative().safe().optional(), paidAt: z.string().nullable().optional(),
  externalRef: z.string().nullable().optional(),
  pix: z.object({ qrcode: z.string().optional(), expirationDate: z.string().nullable().optional() }).nullable().optional(),
});
function transaction(raw: unknown) {
  const parsed = transactionSchema.safeParse(raw);
  if (!parsed.success) throw new PixProviderResponseError("invalid_response");
  return parsed.data;
}
export async function createPantherpayCharge(creds: PantherpayCredentials, input: PantherpayInput) {
  const payload = pantherpayPayload(input);
  if (!input.postbackUrl) throw new Error("Endereço de confirmação indisponível.");
  const callback = new URL(input.postbackUrl);
  if (callback.protocol !== "https:") throw new Error("Endereço de confirmação inválido.");
  const token = randomToken(); callback.searchParams.set("t", token);
  // externalRef is NOT an idempotency key in PantherPay. Never retry this POST.
  const tx = transaction(await call(creds, "/transactions", { ...payload, postbackUrl: callback.toString() }));
  if (tx.amount !== payload.amount || (tx.externalRef != null && tx.externalRef !== input.externalRef)) throw new PixProviderResponseError("invalid_response");
  if (tx.status === "refused" || tx.status === "cancelled") throw new PixProviderRequestError(422);
  const code = tx.pix?.qrcode;
  if (!code || !code.startsWith("000201")) throw new PixProviderResponseError("missing_pix");
  return { chargeId: String(tx.id), qrcode: code, expiresAt: tx.pix?.expirationDate ?? null, webhookToken: token };
}
export async function findPantherpayCharge(creds: PantherpayCredentials, id: string) {
  if (!/^[1-9]\d{0,19}$/.test(id)) throw new PixProviderResponseError("invalid_response");
  const tx = transaction(await call(creds, `/transactions/${id}`));
  if (String(tx.id) !== id) throw new PixProviderResponseError("invalid_response");
  const paid = (tx.status === "paid" || tx.status === "approved") && Boolean(tx.paidAt) && tx.paidAmount === tx.amount;
  return { status: tx.status === "chargeback" ? "charged_back" : tx.status, paid, amount: (paid ? tx.paidAmount ?? 0 : tx.amount) / 100 };
}
export async function testPantherpayConnection(creds: PantherpayCredentials) {
  const parsed = z.object({ blocked: z.boolean(), status: z.string().optional(), apiBlocked: z.boolean().optional(), permissions: z.object({ isPixAvailable: z.boolean() }).optional() }).safeParse(await call(creds, "/company"));
  if (!parsed.success) throw new PixProviderResponseError("invalid_response");
  // The live /company response omits permissions despite the documentation.
  // Authenticate the approved account without claiming unreported Pix permission.
  const account = parsed.data;
  const ok = !account.blocked && account.apiBlocked !== true && account.permissions?.isPixAvailable !== false &&
    (account.permissions?.isPixAvailable === true || account.status === "APPROVED");
  return { ok, mensagem: ok
    ? account.permissions?.isPixAvailable === true ? "Conexão PantherPay aprovada. Pix liberado na conta; nenhuma cobrança foi criada."
      : "Conexão PantherPay aprovada. Chaves válidas e conta aprovada; a emissão do Pix ainda não foi testada."
    : "Conta PantherPay bloqueada, não aprovada ou sem liberação para Pix." };
}
