import { requirePaymentCustomer } from "./payment-customer";
import { parseProvider, providerForOrder } from "./payment-providers";
import { getSpeedpagCredentials, speedpagCredentialsFromRow, createPixCharge, findPixCharge, SpeedpagRequestError, SpeedpagResponseError } from "./speedpag.server";
import { getIronpayCredentials, ironpayCredentialsFromRow, createIronpayCharge, findIronpayCharge, IronpayRequestError, IronpayResponseError } from "./ironpay.server";
import { getKirvusCredentials, kirvusCredentialsFromRow, createKirvusCharge, findKirvusCharge, kirvusPayload, KirvusRequestError, KirvusResponseError } from "./kirvus.server";
import { ironpayPayload } from "./ironpay-payload";
import type { PixChargeInput } from "./speedpag.server";
type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
type GatewayInput = Omit<PixChargeInput, "items" | "customer"> & {
  shippingFee: number;
  items: { id: string; title: string; price: number; quantity: number }[];
  customer: Record<string, string>;
};
export type GatewayCharge = { chargeId: string; qrcode: string; expiresAt: string | null; webhookToken?: string | null };
function customerInput(input: GatewayInput): GatewayInput {
  return { ...input, customer: { ...input.customer,
    documento: input.customer['documento'] || input.customer['cpf'] || "",
  } };
}
export async function getPaymentGateway(client: AdminClient, orderProvider?: unknown) {
  const isOrder = orderProvider !== undefined;
  let provider;
  let activeRow = null;
  if (isOrder) provider = providerForOrder(orderProvider);
  else {
    const { data, error } = await client.from("payment_apis").select("id,name,provider,api_url,public_key,secret_key,environment,webhook_url,provider_config").eq("enabled", true).maybeSingle();
    if (error) throw new Error("Não foi possível confirmar uma única plataforma de pagamento ativa.");
    if (!data) return null;
    activeRow = data;
    provider = parseProvider(data.provider);
  }
  if (provider === "kirvus") {
    const creds = isOrder ? await getKirvusCredentials(client, false) : kirvusCredentialsFromRow(activeRow);
    if (!creds) return null;
    return { provider, webhookUrl: creds.webhookUrl,
      validate: (input: GatewayInput) => { kirvusPayload({ ...customerInput(input), externalRef: "validation" }); },
      create: (input: GatewayInput): Promise<GatewayCharge> => createKirvusCharge(creds, customerInput(input)),
      find: (id: string) => findKirvusCharge(creds, id) };
  }
  if (provider === "ironpay") {
    const creds = isOrder ? await getIronpayCredentials(client, false) : ironpayCredentialsFromRow(activeRow);
    if (!creds) return null;
    return { provider, webhookUrl: creds.webhookUrl,
      validate: (input: GatewayInput) => { ironpayPayload(customerInput(input), creds.mappings); },
      create: (input: GatewayInput): Promise<GatewayCharge> => createIronpayCharge(creds, customerInput(input)),
      find: (id: string) => findIronpayCharge(creds, id) };
  }
  const creds = isOrder ? await getSpeedpagCredentials(client, { onlyEnabled: false }) : speedpagCredentialsFromRow(activeRow);
  if (!creds) return null;
  return { provider, webhookUrl: creds.webhookUrl, validate: (input: GatewayInput) => { requirePaymentCustomer(customerInput(input).customer); },
    create: (input: GatewayInput): Promise<GatewayCharge> => createPixCharge(creds, customerInput(input)), find: (id: string) => findPixCharge(creds, id) };
}
export function paymentFailureStatus(error: unknown) {
  return error instanceof IronpayRequestError || error instanceof SpeedpagRequestError || error instanceof KirvusRequestError ? error.status : null;
}
export function paymentFailureCategory(error: unknown) {
  return error instanceof IronpayResponseError || error instanceof SpeedpagResponseError || error instanceof KirvusResponseError || error instanceof KirvusRequestError ? error.category : "provider_failure";
}
