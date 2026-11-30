import { requirePaymentCustomer } from "./payment-customer";
import { parseProvider, providerForOrder } from "./payment-providers";
import { getSpeedpagCredentials, speedpagCredentialsFromRow, createPixCharge, findPixCharge, SpeedpagRequestError, SpeedpagResponseError } from "./speedpag.server";
import { getIronpayCredentials, ironpayCredentialsFromRow, createIronpayCharge, findIronpayCharge, IronpayRequestError, IronpayResponseError } from "./ironpay.server";
import { getKirvusCredentials, kirvusCredentialsFromRow, createKirvusCharge, findKirvusCharge, kirvusPayload, KirvusRequestError, KirvusResponseError } from "./kirvus.server";
import { freepayCredentialsFromRow, getFreepayCredentials, createFreepayCharge, findFreepayCharge, freepayPayload, hidefyCredentialsFromRow, getHidefyCredentials, createHidefyCharge, findHidefyCharge, hidefyPayload, PixProviderRequestError, PixProviderResponseError } from "./freepay-hidefy.server";
import { lulapayCredentialsFromRow, getLulapayCredentials, createLulapayCharge, findLulapayCharge, lulapayPayload } from "./lulapay.server";
import { paradiseCredentialsFromRow, getParadiseCredentials, createParadiseCharge, findParadiseCharge, paradisePayload } from "./paradise.server";
import { pantherpayCredentialsFromRow, getPantherpayCredentials, createPantherpayCharge, findPantherpayCharge, pantherpayPayload } from "./pantherpay.server";
import { ironpayPayload } from "./ironpay-payload";
import { GATEWAY_ITEM_NAME } from "./gateway-identity";
import type { PixChargeInput } from "./speedpag.server";
type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
type GatewayInput = Omit<PixChargeInput, "items" | "customer"> & {
  shippingFee: number;
  items: { id: string; title: string; price: number; quantity: number }[];
  customer: Record<string, string>;
};
export type GatewayCharge = { chargeId: string; qrcode: string; expiresAt: string | null; webhookToken?: string | null };
/** Nome exibido nas plataformas de pagamento; o pedido salvo mantém os títulos reais. */
export { GATEWAY_ITEM_NAME };
function customerInput(input: GatewayInput): GatewayInput {
  return { ...input, items: input.items.map(item => ({ ...item, title: GATEWAY_ITEM_NAME })), customer: { ...input.customer,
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
  if (provider === "pantherpay") {
    const creds = isOrder ? await getPantherpayCredentials(client) : pantherpayCredentialsFromRow(activeRow);
    if (!creds) return null;
    return { provider, webhookUrl: creds.webhookUrl,
      validate: (input: GatewayInput) => { pantherpayPayload({ ...customerInput(input), externalRef: "validation" }); },
      create: (input: GatewayInput): Promise<GatewayCharge> => createPantherpayCharge(creds, customerInput(input)),
      find: (id: string) => findPantherpayCharge(creds, id) };
  }
  if (provider === "kirvus") {
    const creds = isOrder ? await getKirvusCredentials(client, false) : kirvusCredentialsFromRow(activeRow);
    if (!creds) return null;
    return { provider, webhookUrl: creds.webhookUrl,
      validate: (input: GatewayInput) => { kirvusPayload({ ...customerInput(input), externalRef: "validation" }); },
      create: (input: GatewayInput): Promise<GatewayCharge> => createKirvusCharge(creds, customerInput(input)),
      find: (id: string) => findKirvusCharge(creds, id) };
  }
  if (provider === "korvex") {
    const creds = isOrder ? await getKirvusCredentials(client, false, "korvex") : kirvusCredentialsFromRow(activeRow, "korvex");
    if (!creds) return null;
    return { provider, webhookUrl: creds.webhookUrl,
      validate: (input: GatewayInput) => { kirvusPayload({ ...customerInput(input), externalRef: "validation" }); },
      create: (input: GatewayInput): Promise<GatewayCharge> => createKirvusCharge(creds, customerInput(input)),
      find: (id: string) => findKirvusCharge(creds, id) };
  }
  if (provider === "freepay") {
    const creds = isOrder ? await getFreepayCredentials(client) : freepayCredentialsFromRow(activeRow);
    if (!creds) return null;
    return { provider, webhookUrl: creds.webhookUrl,
      validate: (input: GatewayInput) => { freepayPayload({ ...customerInput(input), externalRef: "validation" }); },
      create: (input: GatewayInput): Promise<GatewayCharge> => createFreepayCharge(creds, customerInput(input)),
      find: (id: string) => findFreepayCharge(creds, id) };
  }
  if (provider === "hidefy") {
    const creds = isOrder ? await getHidefyCredentials(client) : hidefyCredentialsFromRow(activeRow);
    if (!creds) return null;
    return { provider, webhookUrl: creds.webhookUrl,
      validate: (input: GatewayInput) => { hidefyPayload({ ...customerInput(input), externalRef: "validation" }); },
      create: (input: GatewayInput): Promise<GatewayCharge> => createHidefyCharge(creds, customerInput(input)),
      find: (id: string) => findHidefyCharge(creds, id) };
  }
  if (provider === "lulapay") {
    const creds = isOrder ? await getLulapayCredentials(client) : lulapayCredentialsFromRow(activeRow);
    if (!creds) return null;
    return { provider, webhookUrl: creds.webhookUrl,
      validate: (input: GatewayInput) => { lulapayPayload({ ...customerInput(input), externalRef: "validation" }); },
      create: (input: GatewayInput): Promise<GatewayCharge> => createLulapayCharge(creds, customerInput(input)),
      find: (id: string) => findLulapayCharge(creds, id) };
  }
  if (provider === "paradise") {
    const creds = isOrder ? await getParadiseCredentials(client) : paradiseCredentialsFromRow(activeRow);
    if (!creds) return null;
    return { provider, webhookUrl: creds.webhookUrl,
      validate: (input: GatewayInput) => { paradisePayload({ ...customerInput(input), externalRef: "validation" }, creds.productHashes); },
      create: (input: GatewayInput): Promise<GatewayCharge> => createParadiseCharge(creds, customerInput(input)),
      find: (id: string) => findParadiseCharge(creds, id) };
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
  return error instanceof IronpayRequestError || error instanceof SpeedpagRequestError || error instanceof KirvusRequestError || error instanceof PixProviderRequestError ? error.status : null;
}
export function paymentFailureCategory(error: unknown) {
  return error instanceof IronpayResponseError || error instanceof SpeedpagResponseError || error instanceof KirvusResponseError || error instanceof KirvusRequestError || error instanceof PixProviderRequestError || error instanceof PixProviderResponseError ? error.category : "provider_failure";
}
