import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPaymentSettings, savePaymentSettings, selectPaymentProvider, testPaymentProvider } from "@/lib/payment-settings.functions";
import { selectableProviders, providerNames, providerBases, parseProvider, providersWithPublicKey, type PaymentProvider } from "@/lib/payment-providers";
import { products } from "@/data/products";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Circle, Radio, Save, ShieldCheck, Zap } from "lucide-react";
export const Route = createFileRoute("/_authenticated/admin/api")({
  head: () => ({ meta: [
    { title: "API de pagamentos — Lar Achadinhos" },
    { name: "description", content: "Configure PantherPay e as demais gateways e escolha a plataforma de Pix da Lar Achadinhos." },
    { name: "robots", content: "noindex" },
    { property: "og:title", content: "API de pagamentos — Lar Achadinhos" },
    { property: "og:description", content: "Gerencie PantherPay e as plataformas de pagamento Pix no painel da loja." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: PaymentSettings,
});
const field = "mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground";
function PaymentSettings() {
  const [provider, setProvider] = useState<PaymentProvider>("kirvus");
  const [loadedProvider, setLoadedProvider] = useState<PaymentProvider | null>(null);
  const [publicKey, setPublicKey] = useState(""); const [secret, setSecret] = useState("");
  const [offers, setOffers] = useState<Record<string,string>>({});
  const [productHashes, setProductHashes] = useState<Record<string,string>>({});
  const [webhookUrl, setWebhookUrl] = useState(""); const [webhookSecret, setWebhookSecret] = useState(""); const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; mensagem: string } | null>(null);
  const getFn = useServerFn(getPaymentSettings); const saveFn = useServerFn(savePaymentSettings);
  const selectFn = useServerFn(selectPaymentProvider); const testFn = useServerFn(testPaymentProvider);
  const qc = useQueryClient();
  const config = useQuery({ queryKey: ["admin", "payment-settings", provider], queryFn: () => getFn({ data: { provider } }), staleTime: 30_000 });
  useEffect(() => {
    const data = config.data;
    if (!data) return;
    setPublicKey(data.publicKey); setSecret(""); setWebhookSecret(""); setOffers(data.mappings.offers ?? {});
    setProductHashes(data.mappings.products ?? {}); setWebhookUrl(data.webhookUrl); setNotes(data.notes);
    setLoadedProvider(provider);
  }, [config.data, provider]);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["admin", "payment-settings"] });
  const failed = (e: unknown) => setFeedback({ ok: false, mensagem: e instanceof Error ? e.message : "Não foi possível concluir a ação." });
  const save = useMutation({ mutationFn: () => saveFn({ data: { provider, publicKey, secret, offers, products: productHashes, webhookUrl, notes, webhookSecret } }),
    onSuccess: () => { setSecret(""); setWebhookSecret(""); setFeedback({ ok: true, mensagem: "Configuração salva. Credenciais protegidas." }); refresh(); }, onError: failed });
  const activate = useMutation({ mutationFn: (enabled: boolean) => selectFn({ data: { provider, enabled } }),
    onSuccess: () => { setFeedback({ ok: true, mensagem: "Plataforma de pagamento atualizada." }); refresh(); }, onError: failed });
  const test = useMutation({ mutationFn: () => testFn({ data: { provider } }), onSuccess: setFeedback, onError: failed });
  const busy = config.isPending || loadedProvider !== provider || save.isPending || activate.isPending || test.isPending;
  const active = config.data?.activeProvider;
  const [origin, setOrigin] = useState("https://esteiratkbr.lovable.app");
  useEffect(() => { setOrigin(window.location.origin); }, []);
  const webhook = `${origin}/api/public/webhooks/${provider}`;
  return <div className="space-y-6">
    <section>
      <p className="text-xs font-bold uppercase text-brand">Integração financeira</p>
      <h1 className="mt-1 font-display text-2xl font-bold">API de pagamentos</h1>
      <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">Pix ativo: <strong className="text-foreground">{config.isPending ? "Carregando..." : config.error ? "Não foi possível conferir" : active ? providerNames[parseProvider(active)] : "Nenhuma plataforma"}</strong></p>
    </section>
    <section className="space-y-5 border-t border-border pt-5">
      <div>
        <h2 className="text-sm font-semibold">Gateways</h2>
        <div role="group" aria-label="Plataforma" className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {selectableProviders.map(p => {
            const enabled = active === p;
            const StatusIcon = enabled ? CheckCircle2 : Circle;
            return <Button key={p} type="button" variant="outline" aria-pressed={provider === p}
              disabled={save.isPending || activate.isPending || test.isPending}
              onPointerEnter={() => { void qc.prefetchQuery({ queryKey: ["admin", "payment-settings", p], queryFn: () => getFn({ data: { provider: p } }), staleTime: 30_000 }); }}
              onFocus={() => { void qc.prefetchQuery({ queryKey: ["admin", "payment-settings", p], queryFn: () => getFn({ data: { provider: p } }), staleTime: 30_000 }); }}
              onClick={() => { if (p !== provider) { setProvider(p); setLoadedProvider(null); setSecret(""); setFeedback(null); } }}
              className={`h-auto min-h-20 justify-between gap-3 px-4 py-4 ${provider === p ? "border-brand bg-brand/10" : ""}`}>
              <span className="flex items-center gap-2"><Zap className="size-4 shrink-0 text-brand"/>{providerNames[p]}</span>
              <span className={`flex items-center gap-1.5 text-xs ${enabled ? "text-success" : "text-muted-foreground"}`}>
                <StatusIcon className="size-4 shrink-0"/>{config.isPending ? "Carregando..." : config.error ? "Indisponível" : enabled ? "Ativado" : "Desativado"}
              </span>
            </Button>;
          })}
        </div>
      </div>
      <div className="flex items-center gap-2"><Zap className="size-4 text-brand"/><h2 className="text-lg font-bold">{providerNames[provider]}</h2>
        <span className={`rounded px-2 py-1 text-xs ${config.data?.enabled ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>{config.isPending ? "Carregando..." : config.error ? "Indisponível" : config.data?.enabled ? "Ativado no checkout" : "Desativado"}</span>
      </div>
      {config.error && <p role="alert" className="text-destructive">Não foi possível carregar as configurações.</p>}
      {config.isPending ? <p role="status" className="text-sm text-muted-foreground">Carregando configuração...</p> : config.data && <form className="grid gap-4 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
        {providersWithPublicKey.includes(provider) && <label className="text-sm font-medium sm:col-span-2">Chave pública (public key)
          <input className={field} value={publicKey} onChange={e => setPublicKey(e.target.value)} maxLength={500} autoComplete="off" />
        </label>}
        <label className="text-sm font-medium sm:col-span-2">{provider === "ironpay" ? "Token da API IronPay" : provider === "lulapay" ? "Token da API LulaPay (gwk_...)" : provider === "paradise" ? "Chave secreta Paradise (paradise_...)" : "Chave secreta (secret key)"}
          <input className={field} value={secret} onChange={e => setSecret(e.target.value)} type="password" maxLength={500} autoComplete="new-password"
            placeholder={config.data?.hasSecret ? "Credencial salva — deixe em branco para manter" : "Informe a credencial"}/>
        </label>
        <label className="text-sm font-medium sm:col-span-2">Endereço da API<input className={field} readOnly value={providerBases[provider]}/></label>
        {provider === "ironpay" && <div className="sm:col-span-2">
          <h3 className="font-semibold">Ofertas e produtos IronPay</h3>
          <div className="mt-3 divide-y divide-border">
            {products.map(p => <div key={p.id} className="grid gap-3 py-3 sm:grid-cols-2">
              <p className="text-sm font-medium sm:col-span-2">{p.title}</p>
              <label className="text-xs text-muted-foreground">Código da oferta (offer_hash)
                <input aria-label={`Oferta ${p.id}`} className={field} value={offers[p.id] ?? ""} onChange={e => setOffers({ ...offers, [p.id]: e.target.value.trim() })} maxLength={160}/>
              </label>
              <label className="text-xs text-muted-foreground">Código do produto (product_hash)
                <input aria-label={`Produto ${p.id}`} className={field} value={productHashes[p.id] ?? ""} onChange={e => setProductHashes({ ...productHashes, [p.id]: e.target.value.trim() })} maxLength={160}/>
              </label>
            </div>)}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">E-mail obrigatório. CPF/CNPJ opcional; a emissão depende da aceitação da IronPay.</p>
        </div>}
        {provider === "pantherpay" && <p className="text-sm text-muted-foreground sm:col-span-2">Na PantherPay, abra Integrações e copie a chave pública e a chave secreta. Cada Pix leva automaticamente um endereço de aviso protegido; a loja confere o pagamento diretamente na PantherPay antes de aprovar o pedido.</p>}
        {provider === "korvex" && <p className="text-sm text-muted-foreground sm:col-span-2">No painel da Korvex, abra Integrações → API → Gerar credencial e copie a chave pública (pk_live_…) e a chave secreta. A confirmação do pagamento chega pelo aviso abaixo; use o endereço do site publicado.</p>}
        {provider === "kirvus" && <p className="text-sm text-muted-foreground sm:col-span-2">Copie a chave pública e a chave secreta em Kirvus Pay → Painel → Gateway. A confirmação do pagamento chega pelo aviso abaixo; use o endereço do site publicado.</p>}
        {provider === "freepay" && <p className="text-sm text-muted-foreground sm:col-span-2">Copie a chave pública e a chave secreta em FreePay → Credenciais API. O aviso de pagamento é enviado sozinho em cada Pix, com um código de segurança por pedido; não precisa cadastrar nada no painel da FreePay.</p>}
        {provider === "lulapay" && <p className="text-sm font-medium sm:col-span-2">Na LulaPay, abra API e gere o token gwk_. Cole acima e salve. Cada Pix já recebe automaticamente o endereço de aviso abaixo; o pagamento só é confirmado depois de uma consulta segura à LulaPay.</p>}
        {provider === "paradise" && <div className="sm:col-span-2">
          <h3 className="font-semibold">Código do produto na Paradise (productHash)</h3>
          <p className="text-sm text-muted-foreground">Copie o hash nos detalhes de cada produto no painel da Paradise.</p>
          <div className="mt-3 divide-y divide-border">
            {products.map(p => <label key={p.id} className="block py-3 text-xs text-muted-foreground">{p.title}
              <input aria-label={`Produto Paradise ${p.id}`} className={field} value={productHashes[p.id] ?? ""} onChange={e => setProductHashes({ ...productHashes, [p.id]: e.target.value.trim() })} maxLength={160} placeholder="prod_..."/>
            </label>)}
          </div>
        </div>}
        {provider === "paradise" && <p className="text-sm font-medium sm:col-span-2">Na Paradise, abra Configurações e API e copie a Chave Secreta. Cole acima e salve. Cada Pix já leva o endereço de aviso abaixo; se quiser, cadastre o mesmo endereço como Webhook no portal. O pagamento só é confirmado depois de uma consulta segura à Paradise.</p>}
        {provider === "hidefy" && <>
          <label className="text-sm font-medium sm:col-span-2">Segredo do webhook (whsec_)
            <input className={field} value={webhookSecret} onChange={e => setWebhookSecret(e.target.value)} type="password" maxLength={300} autoComplete="new-password"
              placeholder={config.data?.hasWebhookSecret ? "Segredo salvo — deixe em branco para manter" : "whsec_..."}/>
          </label>
          <p className="text-sm text-muted-foreground sm:col-span-2">Na HideFy: API keys → copie a chave secreta (sk_live_ para vender de verdade). Depois em Webhooks → Novo endpoint, cole o endereço abaixo, marque charge.paid, charge.expired, charge.refunded e charge.failed, e copie o segredo whsec_ para o campo acima.</p>
        </>}
        <div className="sm:col-span-2">
          <p className="flex items-center gap-2 text-sm font-semibold"><Radio className="size-4 text-brand"/>Aviso de pagamento</p>
          <code className="mt-2 block break-all text-xs text-muted-foreground">{webhook}</code>
          <Button type="button" variant="outline" className="mt-2" onClick={() => setWebhookUrl(webhook)}>Usar este endereço</Button>
        </div>
        <label className="text-sm font-medium sm:col-span-2">Endereço de aviso de pagamento
          <input className={field} type="url" value={webhookUrl} onChange={e => setWebhookUrl(e.target.value)} maxLength={300}/>
        </label>
        <label className="text-sm font-medium sm:col-span-2">Observações (opcional)
          <input className={field} value={notes} onChange={e => setNotes(e.target.value)} maxLength={300}/>
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" disabled={busy}><Save className="size-4"/>{save.isPending ? "Salvando..." : "Salvar configuração"}</Button>
          <Button type="button" variant="outline" disabled={busy || !config.data?.hasSecret} onClick={() => test.mutate()}><ShieldCheck className="size-4"/>{test.isPending ? "Testando..." : "Testar conexão"}</Button>
          <Button type="button" variant="outline" disabled={busy || !config.data?.hasSecret} onClick={() => activate.mutate(!config.data?.enabled)}>{config.data?.enabled ? "Desativar Pix" : `Usar ${providerNames[provider]} no checkout`}</Button>
        </div>
      </form>}
      {feedback && <p role="status" className={`border-l-2 p-3 text-sm ${feedback.ok ? "border-success text-success" : "border-destructive text-destructive"}`}>{feedback.mensagem}</p>}
    </section>
  </div>;
}
