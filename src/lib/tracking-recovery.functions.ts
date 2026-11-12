import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { recoveryEmailSchema } from "./tracking-recovery";
import { hasVerifiedPayment, trackingAccessMatches } from "./order-tracking";

const accessSchema = recoveryEmailSchema.extend({ orderId: z.string().uuid(), token: z.string().regex(/^[a-f0-9]{64}$/) });

/** Keeps the original tab-saved access check for existing checkout links. */
export const requestTrackingRecovery = createServerFn({ method: "POST" })
  .inputValidator(input => accessSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("pix_orders")
      .select("id,email,customer,status,payment_verified_at,tracking_access_hash").eq("id", data.orderId).maybeSingle();
    if (error || !order || !hasVerifiedPayment(order) || !await trackingAccessMatches(data.token, order.tracking_access_hash)) return { allowed: false };
    const customer = order.customer && typeof order.customer === "object" && !Array.isArray(order.customer) ? order.customer : {};
    const email = order.email || (typeof customer["email"] === "string" ? customer["email"] : "");
    return { allowed: email.trim().toLowerCase() === data.email };
  });

async function lookupHash(kind: "email" | "ip", value: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`order-recovery-rate-limit-v1:${kind}:${value}`));
  return Array.from(new Uint8Array(signature), n => n.toString(16).padStart(2, "0")).join("");
}

function recoveredItems(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const row = item as Record<string, unknown>;
    const quantity = Number(row["quantity"] ?? 1);
    const price = Number(row["price"] ?? 0);
    if (typeof row["id"] !== "string" || typeof row["title"] !== "string" || !Number.isInteger(quantity) || quantity <= 0 || !Number.isFinite(price) || price < 0) return [];
    return [{ id: row["id"], title: row["title"].slice(0, 180), quantity, price }];
  });
}

/**
 * Public, rate-limited recovery of verified paid orders. The database function
 * returns no name, address, document, provider credentials or payment payload.
 * Each result gets the same revocable HMAC capability used by order emails.
 */
export const lookupTrackingOrders = createServerFn({ method: "POST" })
  .inputValidator(input => recoveryEmailSchema.parse(input))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const secret = process.env["LOVABLE_API_KEY"];
    if (!secret) throw new Error("Não foi possível consultar o pedido agora.");
    const ip = getRequestHeader("cf-connecting-ip")?.trim() || getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const [emailHash, ipHash] = await Promise.all([lookupHash("email", data.email, secret), lookupHash("ip", ip, secret)]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: allowed, error: limitError } = await supabaseAdmin.rpc("consume_tracking_lookup", { _email_hash: emailHash, _ip_hash: ipHash });
    if (limitError) throw new Error("Não foi possível consultar o pedido agora.");
    if (allowed !== true) return { status: "rate_limited" as const, orders: [] };

    const { data: rows, error } = await supabaseAdmin.rpc("find_paid_tracking_orders", { _email: data.email });
    if (error) throw new Error("Não foi possível consultar o pedido agora.");
    const { emailTrackingToken } = await import("./email-tracking-access.server");
    const orders = await Promise.all((rows ?? []).map(async row => ({
      id: row.id,
      createdAt: row.created_at,
      total: Number(row.amount),
      email: data.email,
      trackingToken: await emailTrackingToken(row.id, row.tracking_access_hash, secret),
      items: recoveredItems(row.items),
    })));
    return { status: orders.length ? "found" as const : "not_found" as const, orders };
  });
