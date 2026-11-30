import { providerBases, providerNames } from "./payment-providers";
type Keys = { publicKey?: string | undefined; secretKey?: string | undefined; webhookSecret?: string | undefined };
export function protectedConfig(provider: string, keys: Keys) {
  if (provider !== "freepay" && provider !== "hidefy" && provider !== "kirvus" && provider !== "lulapay" && provider !== "paradise" && provider !== "korvex" && provider !== "pantherpay") return null;
  const needsPublicKey = provider === "freepay" || provider === "kirvus" || provider === "korvex" || provider === "pantherpay";
  if (!keys.secretKey || (needsPublicKey && !keys.publicKey) || (provider === "hidefy" && !keys.webhookSecret)) return null;
  return { provider, name: providerNames[provider], api_url: providerBases[provider], public_key: needsPublicKey ? keys.publicKey : null,
    secret_key: keys.secretKey, provider_config: provider === "hidefy" ? { webhook_secret: keys.webhookSecret } : {},
    webhook_url: `https://esteiratkbr.lovable.app/api/public/webhooks/${provider}` };
}
export function getProtectedConfig(provider: string) {
  return protectedConfig(provider, provider === "kirvus" ? { publicKey: process.env['KIRVUS_PUBLIC_KEY'], secretKey: process.env['KIRVUS_SECRET_KEY'] } : provider === "korvex" ? { publicKey: process.env['KORVEX_PUBLIC_KEY'], secretKey: process.env['KORVEX_SECRET_KEY'] } : provider === "freepay" ? { publicKey: process.env['FREEPAY_PUBLIC_KEY'], secretKey: process.env['FREEPAY_SECRET_KEY'] }
    : provider === "pantherpay" ? { publicKey: process.env['PANTHERPAY_PUBLIC_KEY'], secretKey: process.env['PANTHERPAY_SECRET_KEY'] }
    : provider === "lulapay" ? { secretKey: process.env['LULAPAY_SECRET_KEY'] }
    : provider === "paradise" ? { secretKey: process.env['PARADISE_SECRET_KEY'] }
    : { secretKey: process.env['HIDEFY_SECRET_KEY'], webhookSecret: process.env['HIDEFY_WEBHOOK_SECRET'] });
}
export async function ensureProtectedConfig(client: any, provider: string) {
  if (provider !== "freepay" && provider !== "hidefy" && provider !== "kirvus" && provider !== "lulapay" && provider !== "paradise" && provider !== "korvex" && provider !== "pantherpay") return;
  const { data: row, error } = await client.from("payment_apis").select("id,public_key,secret_key,provider_config").eq("provider", provider).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Não foi possível conferir as credenciais. Nenhuma alteração foi feita.");
  const complete = row?.secret_key && (provider === "hidefy" ? row.provider_config?.webhook_secret : provider === "lulapay" || provider === "paradise" ? true : row.public_key);
  if (complete) return;
  const config = getProtectedConfig(provider);
  if (!config) throw new Error("Cadastre todas as chaves da plataforma no formulário seguro.");
  const merged = { ...config, public_key: row?.public_key || config.public_key, secret_key: row?.secret_key || config.secret_key,
    provider_config: { ...(row?.provider_config ?? {}), ...(row?.provider_config?.webhook_secret ? {} : config.provider_config) } };
  const result = row ? await client.from("payment_apis").update(merged).eq("id", row.id)
    : await client.from("payment_apis").insert({ ...merged, enabled: false, environment: "producao" });
  if (result.error) throw new Error("Não foi possível conectar as chaves protegidas à plataforma.");
}