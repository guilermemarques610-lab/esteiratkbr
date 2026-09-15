import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error) throw error;
  if (data !== true) throw new Error("Acesso restrito ao administrador.");
}

export type PaymentApi = {
  id: string;
  name: string;
  provider: string;
  environment: string;
  api_url: string | null;
  public_key: string | null;
  webhook_url: string | null;
  notes: string | null;
  enabled: boolean;
  hasSecret: boolean;
  created_at: string;
};

/** Lista as APIs de pagamento cadastradas — a chave secreta nunca é devolvida. */
export const listPaymentApis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PaymentApi[]> => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("payment_apis")
      .select(
        "id, name, provider, environment, api_url, public_key, secret_key, webhook_url, notes, enabled, created_at",
      )
      .order("created_at", { ascending: true });
    if (error) throw error;
    return (data ?? []).map((row: Record<string, any>) => ({
      id: row['id'],
      name: row['name'],
      provider: row['provider'],
      environment: row['environment'],
      api_url: row['api_url'] ?? null,
      public_key: row['public_key'] ?? null,
      webhook_url: row['webhook_url'] ?? null,
      notes: row['notes'] ?? null,
      enabled: Boolean(row['enabled']),
      hasSecret: Boolean(row['secret_key']),
      created_at: row['created_at'],
    }));
  });

type SaveInput = {
  name: string;
  provider: string;
  environment: string;
  api_url?: string | null;
  public_key?: string | null;
  secret_key?: string | null;
  webhook_url?: string | null;
  notes?: string | null;
};

const clean = (value: unknown, max: number) => {
  const text = typeof value === "string" ? value.trim() : "";
  return text ? text.slice(0, max) : null;
};

/** Cadastra uma API de pagamento. A chave secreta fica só no servidor. */
export const savePaymentApi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: SaveInput) => {
    const name = clean(input.name, 60);
    if (!name || name.length < 2) throw new Error("Dê um nome para a API (ex: Iron Pay).");
    return {
      name,
      provider: clean(input.provider, 40) ?? "custom",
      environment: input.environment === "sandbox" ? "sandbox" : "producao",
      api_url: clean(input.api_url, 300),
      public_key: clean(input.public_key, 500),
      secret_key: clean(input.secret_key, 500),
      webhook_url: clean(input.webhook_url, 300),
      notes: clean(input.notes, 300),
    };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("payment_apis").insert(data);
    if (error) throw error;
    return { ok: true };
  });

/** Liga/desliga uma API de pagamento. */
export const togglePaymentApi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; enabled: boolean }) => ({
    id: String(input.id),
    enabled: Boolean(input.enabled),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("payment_apis")
      .update({ enabled: data.enabled, updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

/** Remove uma API de pagamento. */
export const deletePaymentApi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => ({ id: String(input.id) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("payment_apis").delete().eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });
