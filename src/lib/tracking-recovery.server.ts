import { recoveryOrderAllowed } from "./tracking-recovery";
import { emailTrackingToken } from "./email-tracking-access.server";
import { privateTrackingLink, siteOrigin } from "./order-email.server";
import { sendTemplateEmail } from "./email-templates/send-email";
import { trackingTokenHash } from "./order-tracking";

type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
export async function sendTrackingRecovery(admin: AdminClient, email: string, secret: string, send = sendTemplateEmail) {
  const matches = new Map<string, { id: string; tracking_access_hash: string }>();
  // Escaped exact case-insensitive matching, never an arbitrary recipient list.
  const pattern = email.replace(/[\\%_]/g, value => `\\${value}`);
  for (const column of ["email", "customer->>email"]) {
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await admin.from("pix_orders")
        .select("id,email,customer,status,payment_verified_at,tracking_access_hash")
        .eq("status", "pago").not("payment_verified_at", "is", null)
        .ilike(column, pattern).order("id").range(offset, offset + 499);
      if (error) throw new Error("Não foi possível solicitar o acompanhamento. Tente novamente.");
      for (const order of data ?? []) {
        if (order.tracking_access_hash && recoveryOrderAllowed(order, email)) matches.set(order.id, { id: order.id, tracking_access_hash: order.tracking_access_hash });
      }
      if ((data?.length ?? 0) < 500) break;
    }
  }
  if (!matches.size) return;
  const orders = await Promise.all(Array.from(matches.values(), async order => ({
    label: `Pedido ${order.id.slice(0, 8).toUpperCase()}`,
    url: privateTrackingLink(siteOrigin(), order.id, await emailTrackingToken(order.id, order.tracking_access_hash, secret)),
  })));
  await send("tracking-recovery", email, {
    templateData: { orders }, senderName: null,
    idempotencyKey: `tracking-recovery-${await trackingTokenHash(email)}-${Math.floor(Date.now() / 300000)}`,
  });
}