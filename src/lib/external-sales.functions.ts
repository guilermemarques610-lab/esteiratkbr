import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Admin-only historical delivery, paginated to keep each invocation bounded. */
export const backfillExternalSales = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({
    cursor: z.string().uuid().nullable().default(null),
    limit: z.number().int().min(1).max(50).default(50),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || isAdmin !== true) throw new Error("Acesso restrito ao administrador.");

    const token = process.env["EXTERNAL_SALES_TOKEN"];
    if (!token) throw new Error("EXTERNAL_SALES_TOKEN não configurado.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let query = supabaseAdmin.from("pix_orders")
      .select("id, charge_id, email, customer")
      .eq("status", "pago")
      .order("id", { ascending: true })
      .limit(data.limit + 1);
    if (data.cursor) query = query.gt("id", data.cursor);
    const { data: rows, error } = await query;
    if (error) throw error;

    const hasMore = (rows?.length ?? 0) > data.limit;
    const orders = (rows ?? []).slice(0, data.limit);
    const { sendExternalSalesBackfill } = await import("./external-sales.server");
    const result = await sendExternalSalesBackfill(orders, token);
    return {
      ...result,
      processed: orders.length,
      hasMore,
      nextCursor: orders.at(-1)?.id ?? data.cursor,
    };
  });
