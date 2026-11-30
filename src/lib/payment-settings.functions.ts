import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parseProvider, providerNames, providerBases, paymentProviders, providersWithPublicKey } from "./payment-providers";
import { z } from "zod";
async function admin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || data !== true) throw new Error("Acesso restrito ao administrador.");
}
const providerInput = z.object({ provider: z.enum(paymentProviders) });
export const getPaymentSettings = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(providerInput).handler(async ({ data, context }) => {
    await admin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin.from("payment_apis")
      .select("id,public_key,secret_key,provider_config,webhook_url,enabled,notes").eq("provider", data.provider)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) throw new Error("Não foi possível ler a configuração.");
    const { data: active, error: activeError } = await supabaseAdmin.from("payment_apis").select("provider").eq("enabled", true).maybeSingle();
    if (activeError) throw new Error("Não foi possível conferir a plataforma ativa.");
    const { getProtectedConfig } = await import("./protected-payment-config.server");
    const protectedKeys = getProtectedConfig(data.provider);
    return { configured: Boolean(row || protectedKeys), activeProvider: active?.provider ?? null, enabled: Boolean(row?.enabled),
      publicKey: providersWithPublicKey.includes(data.provider) ? row?.public_key ?? "" : "",
      hasWebhookSecret: Boolean((row?.provider_config as any)?.webhook_secret || protectedKeys?.provider_config.webhook_secret),
      hasSecret: Boolean(protectedKeys || row?.secret_key || (data.provider === "ironpay" && process.env['IRONPAY_API_TOKEN']) || (data.provider === "kirvus" && process.env['KIRVUS_SECRET_KEY'])), mappings: (({ webhook_secret: _w, ...rest }) => rest)((row?.provider_config ?? {}) as any) as { offers?: Record<string,string>; products?: Record<string,string> },
      webhookUrl: row?.webhook_url ?? "", notes: row?.notes ?? "" };
  });
export const savePaymentSettings = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(providerInput.extend({ publicKey: z.string().max(500), secret: z.string().max(500),
    offers: z.record(z.string(), z.string().max(160)), products: z.record(z.string(), z.string().max(160)),
    webhookUrl: z.union([z.literal(""), z.string().url().max(300)]), notes: z.string().max(300), webhookSecret: z.string().max(300).optional() }))
  .handler(async ({ data, context }) => {
    await admin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing, error: readError } = await supabaseAdmin.from("payment_apis").select("id,secret_key,provider_config").eq("provider", data.provider)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (readError) throw new Error("Não foi possível conferir as credenciais salvas. Nenhuma alteração foi feita.");
    const secret = data.secret.trim() || existing?.secret_key || (data.provider === "ironpay" ? process.env['IRONPAY_API_TOKEN'] : data.provider === "kirvus" ? process.env['KIRVUS_SECRET_KEY'] : data.provider === "lulapay" ? process.env['LULAPAY_SECRET_KEY'] : data.provider === "paradise" ? process.env['PARADISE_SECRET_KEY'] : undefined);
    if (!secret) throw new Error(data.provider === "ironpay" ? "Informe o token da IronPay." : `Informe a chave secreta da ${providerNames[data.provider]}.`);
    if (providersWithPublicKey.includes(data.provider) && !data.publicKey.trim()) throw new Error(`Informe a chave pública da ${providerNames[data.provider]}.`);
    const webhookSecret = data.webhookSecret?.trim() || String((existing?.provider_config as any)?.webhook_secret ?? "");
    if (data.provider === "hidefy" && !webhookSecret) throw new Error("Informe o segredo do webhook da HideFy (começa com whsec_).");
    const row = { provider: data.provider, name: providerNames[data.provider], api_url: providerBases[data.provider],
      public_key: providersWithPublicKey.includes(data.provider) ? data.publicKey.trim() : null, secret_key: secret,
      provider_config: { offers: data.offers, products: data.products, ...(data.provider === "hidefy" ? { webhook_secret: webhookSecret } : {}) }, webhook_url: data.webhookUrl || null,
      notes: data.notes, updated_at: new Date().toISOString() };
    const result = existing ? await supabaseAdmin.from("payment_apis").update(row).eq("id", existing.id)
      : await supabaseAdmin.from("payment_apis").insert({ ...row, enabled: false, environment: "producao" });
    if (result.error) throw new Error("Não foi possível salvar a plataforma.");
    return { ok: true };
  });
export const selectPaymentProvider = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(providerInput.extend({ enabled: z.boolean() })).handler(async ({ data, context }) => {
    await admin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { ensureProtectedConfig } = await import("./protected-payment-config.server");
    if (data.enabled) await ensureProtectedConfig(supabaseAdmin, data.provider);
    if (data.enabled && data.provider === "ironpay") {
      const { data: row } = await supabaseAdmin.from("payment_apis").select("provider_config").eq("provider", "ironpay")
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      const mappings = row?.provider_config as { offers?: Record<string,string>; products?: Record<string,string> } | undefined;
      const { products } = await import("@/data/products");
      if (products.some(p => !mappings?.offers?.[p.id] || !mappings?.products?.[p.id])) throw new Error("Preencha os códigos de oferta e produto dos sete produtos antes de ativar a IronPay.");
    }
    const { error } = await supabaseAdmin.rpc("select_payment_provider", { _provider: data.enabled ? data.provider : null as unknown as string });
    if (error) throw new Error("Não foi possível trocar a plataforma. Confira as credenciais salvas.");
    return { ok: true };
  });
export const testPaymentProvider = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(providerInput).handler(async ({ data, context }) => {
    await admin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { ensureProtectedConfig } = await import("./protected-payment-config.server");
    await ensureProtectedConfig(supabaseAdmin, data.provider);
    try {
      if (data.provider === "kirvus") {
        const { getKirvusCredentials, testKirvusConnection } = await import("./kirvus.server");
        const creds = await getKirvusCredentials(supabaseAdmin, false);
        if (!creds) return { ok: false, mensagem: "Salve as chaves Kirvus antes de testar." };
        return await testKirvusConnection(creds);
      }
      if (data.provider === "pantherpay") {
        const { getPantherpayCredentials, testPantherpayConnection } = await import("./pantherpay.server");
        const creds = await getPantherpayCredentials(supabaseAdmin);
        if (!creds) return { ok: false, mensagem: "Salve as duas chaves PantherPay antes de testar." };
        return await testPantherpayConnection(creds);
      }
      if (data.provider === "korvex") {
        const { getKirvusCredentials, testKirvusConnection } = await import("./kirvus.server");
        const creds = await getKirvusCredentials(supabaseAdmin, false, "korvex");
        if (!creds) return { ok: false, mensagem: "Salve as chaves Korvex antes de testar." };
        return await testKirvusConnection(creds);
      }
      if (data.provider === "freepay") {
        const { getFreepayCredentials, testFreepayConnection } = await import("./freepay-hidefy.server");
        const creds = await getFreepayCredentials(supabaseAdmin);
        if (!creds) return { ok: false, mensagem: "Salve as chaves FreePay antes de testar." };
        return await testFreepayConnection(creds);
      }
      if (data.provider === "hidefy") {
        const { getHidefyCredentials, testHidefyConnection } = await import("./freepay-hidefy.server");
        const creds = await getHidefyCredentials(supabaseAdmin);
        if (!creds) return { ok: false, mensagem: "Salve a chave secreta e o segredo do webhook da HideFy antes de testar." };
        return await testHidefyConnection(creds);
      }
      if (data.provider === "lulapay") {
        const { getLulapayCredentials, testLulapayConnection } = await import("./lulapay.server");
        const creds = await getLulapayCredentials(supabaseAdmin);
        if (!creds) return { ok: false, mensagem: "Salve o token LulaPay antes de testar." };
        return await testLulapayConnection(creds);
      }
      if (data.provider === "paradise") {
        const { getParadiseCredentials, testParadiseConnection } = await import("./paradise.server");
        const creds = await getParadiseCredentials(supabaseAdmin);
        if (!creds) return { ok: false, mensagem: "Salve a chave secreta Paradise antes de testar." };
        return await testParadiseConnection(creds);
      }
      if (data.provider === "ironpay") {
        const { getIronpayCredentials, testIronpayConnection } = await import("./ironpay.server");
        const creds = await getIronpayCredentials(supabaseAdmin, false);
        if (!creds) return { ok: false, mensagem: "Salve o token IronPay antes de testar." };
        return await testIronpayConnection(creds);
      }
      const { getSpeedpagCredentials, fetchAccount } = await import("./speedpag.server");
      const creds = await getSpeedpagCredentials(supabaseAdmin, { onlyEnabled: false });
      if (!creds) return { ok: false, mensagem: "Salve as chaves Speed Pag antes de testar." };
      const account = await fetchAccount(creds);
      return { ok: account.pixLiberado && !account.apiBloqueada, mensagem: account.pixLiberado && !account.apiBloqueada ? "Conexão Speed Pag aprovada. Pix liberado na conta." : "Conta Speed Pag sem liberação para Pix." };
    } catch { return { ok: false, mensagem: `Não foi possível confirmar a conexão ${providerNames[parseProvider(data.provider)]}. Confira as credenciais e a liberação da conta.` }; }
  });