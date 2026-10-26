import { requirePaymentCustomer } from "./payment-customer";
import { parseProvider, providerForOrder } from "./payment-providers";
import { getSpeedpagCredentials, createPixCharge, findPixCharge, SpeedpagRequestError } from "./speedpag.server";
import { getIronpayCredentials, createIronpayCharge, findIronpayCharge, IronpayRequestError } from "./ironpay.server";
import { ironpayPayload } from "./ironpay-payload";
type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
export async function getPaymentGateway(client: AdminClient, orderProvider?: unknown) {
  const isOrder = orderProvider !== undefined;
  let provider;
  if (isOrder) provider = providerForOrder(orderProvider);
  else {
    const { data } = await client.from("payment_apis").select("provider").eq("enabled", true).order("updated_at", { ascending: false }).limit(1).maybeSingle();
    if (!data) return null;
    provider = parseProvider(data.provider);
  }
  if (provider === "ironpay") {
    const creds = await getIronpayCredentials(client, !isOrder);
    if (!creds) return null;
    return { provider, webhookUrl: creds.webhookUrl,
      validate: (input: any) => { ironpayPayload(input, creds.mappings); },
      create: (input: any) => createIronpayCharge(creds, input),
      find: (id: string) => findIronpayCharge(creds, id) };
  }
  const creds = await getSpeedpagCredentials(client, { onlyEnabled: !isOrder });
  if (!creds) return null;
  return { provider, webhookUrl: creds.webhookUrl, validate: (input: any) => { requirePaymentCustomer(input.customer); },
    create: (input: any) => createPixCharge(creds, input), find: (id: string) => findPixCharge(creds, id) };
}
export function paymentFailureStatus(error: unknown) {
  return error instanceof IronpayRequestError || error instanceof SpeedpagRequestError ? error.status : null;
}