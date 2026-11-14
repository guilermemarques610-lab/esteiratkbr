type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
import { paymentAmountMatches } from "./payment-validation";

/** Confirma um pedido somente após consulta autenticada na plataforma (status + valor em centavos). */
export async function confirmByLookup(admin: AdminClient, provider: "freepay" | "hidefy" | "lulapay" | "paradise", order: { id: string; amount: number | string; status: string; charge_id: string | null }) {
  if (order.status === "pago" || !order.charge_id) return new Response("ok");
  const { getPaymentGateway } = await import("./payment-gateway.server");
  const { observePayment } = await import("./payment-observation.server");
  const gateway = await getPaymentGateway(admin, provider);
  if (!gateway) return new Response("indisponível", { status: 503 });
  try {
    await admin.from("pix_orders").update({ provider_checked_at: new Date().toISOString() }).eq("id", order.id);
    const charge = await gateway.find(order.charge_id);
    await observePayment(admin, order.id, provider, "webhook_lookup", charge.paid ? "paid_lookup" : charge.status);
    if (!charge.paid) return new Response("ok");
    if (!paymentAmountMatches(Number(order.amount), charge.amount)) {
      await observePayment(admin, order.id, provider, "webhook_lookup", "amount_mismatch");
      return new Response("valor divergente", { status: 409 });
    }
    const { confirmOrderPaid } = await import("./pix-confirm.server");
    await confirmOrderPaid(admin, order.id);
    return new Response("ok");
  } catch {
    await observePayment(admin, order.id, provider, "webhook", "lookup_error").catch(() => {});
    return new Response("erro ao conferir", { status: 502 });
  }
}
