import { ironpayPayload, ironpayStatus, type IronpayInput, type IronpayMappings } from "./ironpay-payload";
import { providerBases } from "./payment-providers";
type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
export class IronpayRequestError extends Error {
  constructor(public readonly status: number) { super(`IronPay HTTP ${status}`); }
}
export class IronpayResponseError extends Error {
  constructor(public readonly category: "transport" | "invalid_response" | "missing_pix") { super("IronPay não confirmou um código Pix utilizável."); }
}
export function ironpayCredentialsFromRow(data: {
  secret_key: string | null; provider_config: unknown; webhook_url: string | null; provider?: string;
} | null, onlyEnabled = true) {
  if (data?.provider && data.provider !== "ironpay") return null;
  const token = data?.secret_key?.trim() || process.env['IRONPAY_API_TOKEN']?.trim();
  if (!token || (onlyEnabled && !data)) return null;
  return { token, mappings: (data?.provider_config ?? { offers: {}, products: {} }) as IronpayMappings, webhookUrl: data?.webhook_url ?? null };
}
export async function getIronpayCredentials(client: AdminClient, onlyEnabled = true) {
  let query = client.from("payment_apis").select("provider,secret_key,provider_config,webhook_url").eq("provider", "ironpay");
  if (onlyEnabled) query = query.eq("enabled", true);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Não foi possível ler as credenciais IronPay. Nenhuma cobrança foi enviada.");
  return ironpayCredentialsFromRow(data, onlyEnabled);
}
type Credentials = NonNullable<Awaited<ReturnType<typeof getIronpayCredentials>>>;
async function request(creds: Credentials, path: string, body?: unknown) {
  const url = new URL(`${providerBases.ironpay}${path}`);
  url.searchParams.set("api_token", creds.token);
  // Never expose the URL or provider payload: either can contain credentials.
  let response: Response;
  try {
    response = await fetch(url, { method: body ? "POST" : "GET", redirect: "manual", signal: AbortSignal.timeout(20000),
      headers: { "Content-Type": "application/json", Accept: "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
  } catch { throw new IronpayResponseError("transport"); }
  if (!response.ok) throw new IronpayRequestError(response.status);
  let text: string;
  try { text = await response.text(); } catch { throw new IronpayResponseError("transport"); }
  try { return JSON.parse(text); } catch { throw new IronpayResponseError("invalid_response"); }
}
export async function createIronpayCharge(creds: Credentials, input: IronpayInput) {
  const payload: any = await request(creds, "/transactions", ironpayPayload(input, creds.mappings));
  const data = payload?.data ?? payload;
  if (typeof data?.hash !== "string" || !data.hash.trim() || typeof data?.pix?.pix_qr_code !== "string" || !data.pix.pix_qr_code.trim()) throw new IronpayResponseError("missing_pix");
  return { chargeId: String(data.hash), qrcode: String(data.pix.pix_qr_code), expiresAt: null };
}
export async function findIronpayCharge(creds: Credentials, hash: string) {
  return ironpayStatus(await request(creds, `/transactions/${encodeURIComponent(hash)}`));
}
export async function testIronpayConnection(creds: Credentials) {
  await request(creds, "/balance");
  return { ok: true, mensagem: "Conexão IronPay aprovada. A emissão do Pix precisa ser testada após configurar as ofertas." };
}