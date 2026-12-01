import type { Tables } from "@/integrations/supabase/types";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { analyticsStart, analyticsEnd, ONLINE_WINDOW_MS, type AnalyticsPeriod } from "./analytics-rules";

export const getAdminAnalytics = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { period: AnalyticsPeriod }) => {
    if (!["hoje", "2h", "ontem", "7d", "30d"].includes(input.period)) throw new Error("Período inválido.");
    return input;
  }).handler(async ({ data, context }) => {
    const { data: admin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError || !admin) throw new Error("Acesso restrito.");
    const now = new Date();
    const since = analyticsStart(data.period, now).toISOString();
    const until = analyticsEnd(data.period, now).toISOString();
    const client = context.supabase;
    const loadParallel = async <T,>(build: (cols: string, opts?: { count: "exact"; head: true }) => any, cols: string, orderCol: string): Promise<T[]> => {
      const { count, error: countError } = await build(orderCol, { count: "exact", head: true });
      if (countError) throw countError;
      const pages = Math.ceil((count ?? 0) / 1000) + 1;
      const out: T[][] = new Array(pages);
      let next = 0;
      const worker = async () => {
        while (next < pages) {
          const i = next++;
          const { data: page, error } = await build(cols).order("created_at", { ascending: false }).order(orderCol).range(i * 1000, i * 1000 + 999);
          if (error) throw error;
          out[i] = (page ?? []) as T[];
        }
      };
      await Promise.all(Array.from({ length: Math.min(8, pages) }, worker));
      return out.flat();
    };
    const loadSessions = () => loadParallel<Tables<"analytics_sessions">>((c, o) => client.from("analytics_sessions").select(c, o).gte("created_at", since).lt("created_at", until).eq("is_bot", false).eq("is_test", false), "session_id,visitor_id,browser,attribution,created_at,last_seen,entry_path,referrer,utm_source,utm_campaign,utm_content,ttclid,device,max_stage,stage_rank,max_scroll,seconds,country,region,city,is_bot", "session_id");
    const loadEvents = () => loadParallel<Pick<Tables<"analytics_events">, "name" | "session_id" | "created_at" | "path" | "order_id" | "source">>((c, o) => client.from("analytics_events").select(c, o).gte("created_at", since).lt("created_at", until), "name,session_id,created_at,path,order_id,source", "id");
    const loadOrders = async () => {
      const rows = [];
      for (let offset = 0; ; offset += 1000) {
        // Payment receipts may belong to an older generated order. Include both windows.
        const { data: page, error } = await client.from("pix_orders").select("id,session_id,status,amount,created_at,paid_at,items,customer,pix_qrcode,payment_creation_state,payment_verified_at").or(`and(created_at.gte.${since},created_at.lt.${until}),and(paid_at.gte.${since},paid_at.lt.${until})`).order("created_at", { ascending: false }).order("id").range(offset, offset + 999);
        if (error) throw error;
        // Never return Pix codes to the analytics page, only proof that one is stored.
        rows.push(...(page ?? []).map(({ pix_qrcode, ...order }) => ({ ...order, has_pix: Boolean(pix_qrcode), customer: Object.fromEntries(Object.entries((order.customer ?? {}) as Record<string, unknown>).filter(([key,value]) => typeof value === "string" && (key === "nome" || /^(utm_|ttclid|src)/.test(key))).map(([key,value]) => [key,String(value)])) })));
        if (!page || page.length < 1000) return rows;
      }
    };
    const loadPresence = async () => {
      const { data: active, error } = await client.from("analytics_sessions").select("session_id,visitor_id,last_seen,is_bot,is_test").gte("last_seen", new Date(now.getTime() - ONLINE_WINDOW_MS).toISOString()).eq("is_bot", false).eq("is_test", false);
      if (error) throw error;
      if (!active?.length) return [];
      const ids = active.map(v => v.session_id);
      const { data: presence, error: presenceError } = await client.from("presence").select("session_id,stage,path,last_seen").in("session_id", ids).gte("last_seen", new Date(now.getTime() - ONLINE_WINDOW_MS).toISOString());
      if (presenceError) throw presenceError;
      const seen = new Set<string>();
      return (presence ?? []).sort((a,b) => b.last_seen.localeCompare(a.last_seen)).filter(p => {
        const key = active.find(v => v.session_id === p.session_id)?.visitor_id ?? p.session_id;
        if (seen.has(key)) return false;
        seen.add(key); return true;
      });
    };
    const [sessions, rawEvents, orders, presence] = await Promise.all([loadSessions(), loadEvents(), loadOrders(), loadPresence()]);
    const valid = new Set(sessions.map(s => s.session_id));
    const orderSessionIds = [...new Set(orders.map(o => o.session_id).filter((id): id is string => Boolean(id)))];
    const excludedOrderSessions = new Set<string>();
    for (let start = 0; start < orderSessionIds.length; start += 500) {
      const { data: excludedSessions, error } = await client.from("analytics_sessions").select("session_id").in("session_id",orderSessionIds.slice(start,start+500)).or("is_bot.eq.true,is_test.eq.true");
      if (error) throw error;
      for (const session of excludedSessions ?? []) excludedOrderSessions.add(session.session_id);
    }
    // Payment events outside the entry cohort still stay in the payment ledger, not visitor actions.
    const events = rawEvents.filter(e => valid.has(e.session_id));
    const { count: excluded } = await client.from("analytics_sessions").select("session_id", { count: "exact", head: true }).gte("created_at", since).lt("created_at", until).or("is_bot.eq.true,is_test.eq.true");
    const report = { since, until, sessions, events, orders: orders.filter(o => !o.session_id || !excludedOrderSessions.has(o.session_id)), presence, excluded: excluded ?? 0 };
    // One JSON string instead of a huge object graph: the framework serializer aborts on large row arrays.
    return JSON.stringify(report);
  });
type AnalyticsHandlerReport = {
  since: string; until: string; excluded: number;
  sessions: Record<string, unknown>[];
  events: { name: string; session_id: string; created_at: string; path: string | null; order_id: string | null; source: string }[];
  orders: Record<string, any>[];
  presence: { session_id: string; stage: string; path: string | null; last_seen: string }[];
};
export type AdminAnalyticsReport = AnalyticsHandlerReport;
