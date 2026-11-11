import { z } from "zod";
import { paidOrderTrackingHash, type LastOrder } from "./last-order";

export const recoveryEmailSchema = z.object({ email: z.string().trim().max(254).email().transform(value => value.toLowerCase()) });
export function findSavedTrackingOrders(orders: LastOrder[], email: string) {
  const normalized = recoveryEmailSchema.parse({ email }).email;
  return orders.filter(order => order.email.trim().toLowerCase() === normalized && paidOrderTrackingHash(order));
}
