import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Aba "API de pagamentos" — dedicada à Speed Pag.
 * Guarda as chaves (a secreta nunca volta para a tela) e confere a conta
 * na API oficial: GET /company e GET /balance/available.
 */

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error) throw error;
  if (data !== true) throw new Error("Acesso restrito ao administrador.");
}

export type SpeedpagConfig = {
  cadastrada: boolean;
  id: string | null;
  ativa: boolean;
  ambiente: string;
  apiUrl: string;
  chavePublica: string | null;
  temChaveSecreta: boolean;
  webhookUrl: string | null;
  observacoes: string | null;
  atualizadoEm: string | null;
};

const DEFAULT_BASE = "https://api.speedpag.com.br/v1";

const clean = (value: unknown, max: number) => {
  const text = typeof value === "string" ? value.trim() : "";
  return text ? text.slice(0, max) : null;
};

/** Lê a configuração atual da Speed Pag. */
export const getSpeedpagConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SpeedpagConfig> => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("payment_apis")
      .select("id, environment, api_url, public_key, secret_key, webhook_url, notes, enabled, updated_at")
      .eq("provider", "speedpag")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      return {
        cadastrada: false,
        id: null,
        ativa: false,
        ambiente: "producao",
        apiUrl: DEFAULT_BASE,
        chavePublica: null,
        temChaveSecreta: false,
        webhookUrl: null,
        observacoes: null,
        atualizadoEm: null,
      };
    }
    return {
      cadastrada: true,
      id: String(data.id),
      ativa: Boolean(data.enabled),
      ambiente: String(data.environment ?? "producao"),
      apiUrl: data.api_url ? String(data.api_url) : DEFAULT_BASE,
      chavePublica: data.public_key ? String(data.public_key) : null,
      temChaveSecreta: Boolean(data.secret_key),
      webhookUrl: data.webhook_url ? String(data.webhook_url) : null,
      observacoes: data.notes ? String(data.notes) : null,
      atualizadoEm: data.updated_at ? String(data.updated_at) : null,
    };
  });

type SalvarInput = {
  chavePublica: string;
  chaveSecreta?: string;
  ambiente: string;
  apiUrl?: string;
  webhookUrl?: string;
  observacoes?: string;
};

/** Salva/atualiza as chaves da Speed Pag. A chave secreta em branco mantém a atual. */
export const salvarSpeedpag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: SalvarInput) => {
    const chavePublica = clean(input.chavePublica, 500);
    if (!chavePublica || chavePublica.length < 8) {
      throw new Error("Cole a chave pública da Speed Pag (menu Integrações da sua conta).");
    }
    return {
      chavePublica,
      chaveSecreta: clean(input.chaveSecreta, 500),
      ambiente: input.ambiente === "sandbox" ? "sandbox" : "producao",
      apiUrl: clean(input.apiUrl, 300) ?? DEFAULT_BASE,
      webhookUrl: clean(input.webhookUrl, 300),
      observacoes: clean(input.observacoes, 300),
    };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: existing } = await supabaseAdmin
      .from("payment_apis")
      .select("id, secret_key")
      .eq("provider", "speedpag")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const secret = data.chaveSecreta ?? (existing?.secret_key ? String(existing.secret_key) : null);
    if (!secret) throw new Error("Cole também a chave secreta da Speed Pag.");

    const row = {
      name: "Speed Pag",
      provider: "speedpag",
      environment: data.ambiente,
      api_url: data.apiUrl,
      public_key: data.chavePublica,
      secret_key: secret,
      webhook_url: data.webhookUrl,
      notes: data.observacoes,
      updated_at: new Date().toISOString(),
    };

    if (existing?.id) {
      const { error } = await supabaseAdmin.from("payment_apis").update(row).eq("id", existing.id);
      if (error) throw error;
    } else {
      const { error } = await supabaseAdmin
        .from("payment_apis")
        .insert({ ...row, enabled: false });
      if (error) throw error;
    }
    return { ok: true };
  });

/** Liga/desliga o Pix real da Speed Pag no checkout. */
export const ativarSpeedpag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { ativa: boolean }) => ({ ativa: Boolean(input.ativa) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("payment_apis")
      .update({ enabled: data.ativa, updated_at: new Date().toISOString() })
      .eq("provider", "speedpag");
    if (error) throw error;
    return { ok: true };
  });

/** Apaga as chaves da Speed Pag. */
export const removerSpeedpag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("payment_apis").delete().eq("provider", "speedpag");
    if (error) throw error;
    return { ok: true };
  });

export type TesteSpeedpag = {
  ok: boolean;
  mensagem: string;
  empresa?: string;
  pixLiberado?: boolean;
  apiBloqueada?: boolean;
  ipsPermitidos?: string | null;
  saldo?: number | null;
  aLiberar?: number | null;
};

/** Confere as chaves na Speed Pag (GET /company e GET /balance/available). */
export const testarSpeedpag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<TesteSpeedpag> => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getSpeedpagCredentials, fetchAccount } = await import("@/lib/speedpag.server");
    const creds = await getSpeedpagCredentials(supabaseAdmin, { onlyEnabled: false });
    if (!creds) {
      return { ok: false, mensagem: "Nenhuma chave da Speed Pag salva ainda." };
    }
    try {
      const account = await fetchAccount(creds);
      return {
        ok: !account.apiBloqueada && account.pixLiberado,
        mensagem: account.apiBloqueada
          ? "As chaves funcionam, mas a API da sua conta está bloqueada na Speed Pag."
          : account.pixLiberado
            ? `Conexão aprovada com a conta ${account.empresa}. Pix liberado.`
            : `Conexão aprovada com a conta ${account.empresa}, mas o Pix ainda não está liberado nela.`,
        empresa: account.empresa,
        pixLiberado: account.pixLiberado,
        apiBloqueada: account.apiBloqueada,
        ipsPermitidos: account.ipsPermitidos,
        saldo: account.saldo,
        aLiberar: account.aLiberar,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : "falha na conexão";
      const naoAutorizado = /não autorizado|unauthorized|401/i.test(detail);
      return {
        ok: false,
        mensagem: naoAutorizado
          ? "A Speed Pag recusou as chaves (não autorizado). Confira se copiou a chave pública e a secreta inteiras, se a conta está aprovada e se há liberação de IP no cadastro."
          : `A Speed Pag respondeu: ${detail}`,
      };
    }
  });
