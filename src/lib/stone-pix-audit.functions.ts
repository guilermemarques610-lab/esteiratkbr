import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { isStoneDivergence, type StoneAuditOutcome } from "./stone-pix-audit";

async function requireAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { data: admin, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || admin !== true) throw new Error("Acesso restrito ao administrador.");
}

export const runStonePixAudit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ limit: z.number().int().min(1).max(50).default(25) }).parse(input ?? {}))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { runStoneAuditBatch } = await import("./stone-pix-audit.server");
    return runStoneAuditBatch(supabaseAdmin, data.limit);
  });

export const getStonePixAuditReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { count: eligible, error: eligibleError } = await context.supabase
      .from("pix_orders")
      .select("id", { count: "exact", head: true })
      .ilike("pix_qrcode", "%pix.stone.com.br/pix/v2/%");
    if (eligibleError) throw new Error("Não foi possível contar os Pix Stone.");

    const rows: {
      order_id: string;
      provider: string;
      order_status: string;
      order_amount_cents: number;
      stone_status: string | null;
      stone_amount_cents: number | null;
      outcome: StoneAuditOutcome;
      error_category: string | null;
      checked_at: string;
    }[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data: page, error } = await context.supabase
        .from("stone_pix_audits")
        .select("order_id,provider,order_status,order_amount_cents,stone_status,stone_amount_cents,outcome,error_category,checked_at")
        .order("checked_at", { ascending: false })
        .order("order_id")
        .range(offset, offset + 999);
      if (error) throw new Error("Não foi possível ler as conferências Stone.");
      rows.push(...(page ?? []) as typeof rows);
      if (!page || page.length < 1000) break;
    }

    const count = (outcome: StoneAuditOutcome) => rows.filter(row => row.outcome === outcome).length;
    const divergences = rows.filter(row => isStoneDivergence(row.outcome)).slice(0, 50);
    const { data: orderDates, error: orderDatesError } = divergences.length
      ? await context.supabase
        .from("pix_orders")
        .select("id,created_at")
        .in("id", divergences.map(row => row.order_id))
      : { data: [], error: null };
    if (orderDatesError) throw new Error("Não foi possível ler as datas dos pedidos.");
    const createdAtByOrder = new Map(orderDates.map(order => [order.id, order.created_at]));
    return {
      eligible: eligible ?? 0,
      audited: rows.length,
      matchedPaid: count("matched_paid"),
      matchedUnpaid: count("matched_unpaid"),
      paidMissingLocally: count("paid_missing_locally"),
      paidMissingStone: count("paid_missing_stone"),
      amountMismatch: count("amount_mismatch"),
      failed: count("check_failed"),
      lastCheckedAt: rows[0]?.checked_at ?? null,
      divergences: divergences.map(row => ({ ...row, orderCreatedAt: createdAtByOrder.get(row.order_id) ?? null })),
    };
  });
