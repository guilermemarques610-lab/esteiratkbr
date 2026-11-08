import { providerBases, providerNames } from "./payment-providers";
type Keys = { publicKey?: string | undefined; secretKey?: string | undefined; webhookSecret?: string | undefined };
export function protectedConfig(provider: string, keys: Keys) {
  if (provider !== "freepay" && provider !== "hidefy") return null;
  if (!keys.secretKey || (provider === "freepay" && !keys.publicKey) || (provider === "hidefy" && !keys.webhookSecret)) return null;
  return { provider, name: providerNames[provider], api_url: providerBases[provider], public_key: provider === "freepay" ? keys.publicKey : null,
    secret_key: keys.secretKey, provider_config: provider === "hidefy" ? { webhook_secret: keys.webhookSecret } : {},
    webhook_url: `https://esteiratkbr.lovable.app/api/public/webhooks/${provider}` };
}
export function getProtectedConfig(provider: string) {
  return protectedConfig(provider, provider === "freepay" ? { publicKey: process.env['FREEPAY_PUBLIC_KEY'], secretKey: process.env['FREEPAY_SECRET_KEY'] }
    : { secretKey: process.env['HIDEFY_SECRET_KEY'], webhookSecret: process.env['HIDEFY_WEBHOOK_SECRET'] });
}
export async function ensureProtectedConfig(client: any, provider: string) {
  if (provider !== "freepay" && provider !== "hidefy") return;
  const { data: row, error } = await client.from("payment_apis").select("id,public_key,secret_key,provider_config").eq("provider", provider).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Não foi possível conferir as credenciais. Nenhuma alteração foi feita.");
  if (row?.secret_key && (provider === "freepay" ? row.public_key : row.provider_config?.webhook_secret)) return;
  const config = getProtectedConfig(provider);
  if (!config) throw new Error("Cadastre todas as chaves da plataforma no formulário seguro.");
  const merged = { ...config, public_key: row?.public_key || config.public_key, secret_key: row?.secret_key || config.secret_key,
    provider_config: { ...(row?.provider_config ?? {}), ...(row?.provider_config?.webhook_secret ? {} : config.provider_config) } };
  const result = row ? await client.from("payment_apis").update(merged).eq("id", row.id)
    : await client.from("payment_apis").insert({ ...merged, enabled: false, environment: "producao" });
  if (result.error) throw new Error("Não foi possível conectar as chaves protegidas à plataforma.");
}