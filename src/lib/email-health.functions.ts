import { createServerFn } from "@tanstack/react-start";
import { listEmailLogs } from "@lovable.dev/email-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { summarizeEmailEvents } from "./email-domain-health";

const MAX_PAGES = 25; // hard cap: 2.500 events per read, so the panel never hangs on huge history

/** Admin-only aggregated delivery events for the sender-domain health panel.
 *  Returns counts only — never recipient addresses. */
export const getEmailDomainHealth = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || isAdmin !== true) throw new Error("Acesso restrito ao administrador.");
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("A configuração de e-mail não está disponível neste ambiente.");
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const events: { timestamp: string; event_type: string }[] = [];
    let cursor: string | null = null;
    let truncated = false;
    let historyStartsAt: string | null = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const result = await listEmailLogs(
        { since, limit: 100, ...(cursor ? { cursor } : {}) },
        { apiKey },
      );
      historyStartsAt = result.history_starts_at;
      for (const event of result.data) events.push({ timestamp: event.timestamp, event_type: event.event_type });
      if (!result.pagination.has_more || !result.pagination.next_cursor) break;
      cursor = result.pagination.next_cursor;
      if (page === MAX_PAGES - 1) truncated = true;
    }
    const summary = summarizeEmailEvents(events);
    return {
      ...summary,
      totalEvents: events.length,
      truncated,
      historyStartsAt,
      senderDomain: "notify.suportiktkk.shop",
      fromAddress: "noreply@suportiktkk.shop",
    };
  });
