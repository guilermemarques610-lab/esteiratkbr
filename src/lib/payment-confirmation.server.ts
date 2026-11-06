type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
/** Called only after the adapter has independently verified status and amount. */
export async function claimVerifiedPayment(client: AdminClient, orderId: string, verifiedAt: string) {
  const { data: claimed, error } = await client.from("pix_orders")
    .update({ status:"pago", paid_at:verifiedAt, payment_verified_at:verifiedAt })
    .eq("id",orderId).neq("status","pago").select("id").maybeSingle();
  if (error) throw error;
  return Boolean(claimed);
}