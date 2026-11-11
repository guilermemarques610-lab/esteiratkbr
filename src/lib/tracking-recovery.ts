import { z } from "zod";
import { hasVerifiedPayment } from "./order-tracking";

export const recoveryEmailSchema = z.object({ email: z.string().trim().max(254).email().transform(value => value.toLowerCase()) });
export const recoveryMessage = "Se houver uma compra com pagamento confirmado nesse e-mail, você receberá os links de acompanhamento. Confira seu e-mail e a caixa de spam.";
export function recoveryOrderAllowed(order: { email: string | null; customer: unknown; status: string; payment_verified_at: string | null; tracking_access_hash: string | null }, email: string) {
  const customer = order.customer && typeof order.customer === "object" && !Array.isArray(order.customer) ? order.customer as Record<string, unknown> : {};
  const recipient = order.email || (typeof customer["email"] === "string" ? customer["email"] : "");
  return recipient.trim().toLowerCase() === email && hasVerifiedPayment(order) && Boolean(order.tracking_access_hash);
}