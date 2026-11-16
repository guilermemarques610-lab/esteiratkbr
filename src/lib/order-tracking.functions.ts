import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { hasVerifiedPayment, safeTrackingUrl, shipmentStatuses, trackingAccessMatches } from "./order-tracking";

const accessSchema = z.object({ orderId: z.string().uuid(), token: z.string().regex(/^[a-f0-9]{64}$/) });
export const getCustomerTracking = createServerFn({ method: "POST" })
  .inputValidator(input => accessSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("pix_orders")
      .select("id,status,tracking_access_hash,payment_verified_at,created_at,customer,items,amount,tracking_code,tracking_url,tracking_carrier,tracking_estimated_at")
      .eq("id", data.orderId).maybeSingle();
    if (error) throw new Error("Não foi possível consultar o pedido.");
    if (!order) throw new Error("Link de acompanhamento inválido ou indisponível.");
    const { emailTrackingAccessMatches } = await import("./email-tracking-access.server");
    const accessAllowed = await trackingAccessMatches(data.token, order.tracking_access_hash) ||
      await emailTrackingAccessMatches(data.token, order.id, order.tracking_access_hash, process.env["LOVABLE_API_KEY"]);
    if (!accessAllowed) throw new Error("Link de acompanhamento inválido ou indisponível.");
    if (!hasVerifiedPayment(order)) return { verified: false as const, order: null, events: [] };
    const { data: events, error: eventError } = await supabaseAdmin.from("order_tracking_events")
      .select("id,status,description,occurred_at,city,region,proof_url").eq("order_id", order.id).order("occurred_at", { ascending: false });
    if (eventError) throw new Error("Não foi possível consultar as movimentações.");
    let url: string | null = null;
    const customer = order.customer && typeof order.customer === "object" && !Array.isArray(order.customer) ? order.customer : {};
    const city = typeof customer['cidade'] === "string" ? customer['cidade'].trim().slice(0, 120) || null : null;
    const region = typeof customer['estado'] === "string" ? customer['estado'].trim().slice(0, 2).toUpperCase() || null : null;
    const { findTrackingDestination } = await import("./tracking-geography");
    let destination = findTrackingDestination(city, region);
    if (!destination) {
      // Cidade/UF digitadas não bateram: usa a cidade oficial do CEP do comprador.
      const { lookupCityByCep } = await import("./cep-lookup.server");
      const byCep = await lookupCityByCep(customer['cep']);
      if (byCep) destination = findTrackingDestination(byCep.city, byCep.region);
    }
    try { url = safeTrackingUrl(order.tracking_url ?? ""); } catch { /* legacy unsafe URL is not exposed */ }
    const { getCatalogItem } = await import("@/data/products");
    const items = (Array.isArray(order.items) ? order.items : []).map((i: any) => {
      const id = typeof i?.id === "string" ? i.id : "";
      const canonical = id ? getCatalogItem(id) : undefined;
      const image = typeof canonical?.image === "string" && canonical.image ? canonical.image : null;
      return { id, title: String(i?.title ?? "Produto"), quantity: Number(i?.quantity ?? 1), price: Number(i?.price ?? 0), image };
    });
    return { verified: true as const, order: { id: order.id, createdAt: order.created_at, paidAt: order.payment_verified_at, city, region, destination,
      items, amount: Number(order.amount), code: order.tracking_code, carrier: order.tracking_carrier, estimatedAt: order.tracking_estimated_at, url }, events: events ?? [] };
  });

async function checkAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || data !== true) throw new Error("Acesso restrito ao administrador.");
}
const shipmentSchema = z.object({ orderId: z.string().uuid(), carrier: z.string().trim().max(120), code: z.string().trim().max(120),
  url: z.string().max(2000).transform(safeTrackingUrl), estimatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")) });
export const saveShipment = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(input => shipmentSchema.parse(input)).handler(async ({ data, context }) => {
    await checkAdmin(context);
    const { error } = await context.supabase.from("pix_orders").update({ tracking_carrier: data.carrier || null,
      tracking_code: data.code || null, tracking_url: data.url, tracking_estimated_at: data.estimatedAt || null }).eq("id", data.orderId);
    if (error) throw error;
    return { ok: true };
  });
export const addShipmentEvent = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ orderId: z.string().uuid(), status: z.enum(shipmentStatuses), description: z.string().trim().min(1).max(1000),
    occurredAt: z.string().datetime({ offset: true }), city: z.string().trim().max(120), region: z.string().trim().max(120),
    proofUrl: z.string().max(2000).transform(safeTrackingUrl) }).parse(input))
  .handler(async ({ data, context }) => {
    await checkAdmin(context);
    if (Date.parse(data.occurredAt) > Date.now()) throw new Error("Uma movimentação real não pode ter data futura.");
    const { data: order } = await context.supabase.from("pix_orders").select("status,payment_verified_at,created_at").eq("id", data.orderId).maybeSingle();
    if (!order || !hasVerifiedPayment(order)) throw new Error("O pagamento ainda não foi confirmado pela plataforma.");
    if (Date.parse(data.occurredAt) < Date.parse(order.created_at)) throw new Error("A movimentação não pode ser anterior ao pedido.");
    const { error } = await context.supabase.from("order_tracking_events").insert({ order_id: data.orderId, status: data.status,
      description: data.description, occurred_at: data.occurredAt, city: data.city || null, region: data.region || null, proof_url: data.proofUrl });
    if (error) throw error;
    return { ok: true };
  });
export const revokeTrackingAccess = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ orderId: z.string().uuid() }).parse(input)).handler(async ({ data, context }) => {
    await checkAdmin(context);
    const { error } = await context.supabase.from("pix_orders").update({ tracking_access_hash: null }).eq("id", data.orderId);
    if (error) throw error;
    return { ok: true };
  });