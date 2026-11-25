import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TikTokPixelCard } from "@/components/admin/TikTokPixelCard";
import { StonePixAuditPanel } from "@/components/admin/StonePixAuditPanel";
import { CreditCard, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/pagamentos")({
  head: () => ({ meta: [
    { title: "Checkout e Pix | Lar Achadinhos" },
    { name: "description", content: "Configurações do checkout, rastreamento e plataformas de pagamento da loja." },
    { property: "og:title", content: "Checkout e Pix | Lar Achadinhos" },
    { property: "og:description", content: "Configurações do checkout e pagamentos da loja." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminPagamentos,
});

type Provider = {
  id: string;
  name: string;
  kind: string;
  enabled: boolean;
  api_url: string | null;
  api_key: string | null;
  webhook_url: string | null;
  notes: string | null;
};

const KINDS = [
  { id: "mercadopago", label: "Mercado Pago" },
  { id: "asaas", label: "Asaas" },
  { id: "pushinpay", label: "PushinPay" },
  { id: "efi", label: "Efí (Gerencianet)" },
  { id: "custom", label: "Outra plataforma" },
];

const emptyForm = {
  name: "",
  kind: "custom",
  api_url: "",
  api_key: "",
  webhook_url: "",
  notes: "",
};

function AdminPagamentos() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const providers = useQuery({
    queryKey: ["admin", "providers"],
    staleTime: 30_000,
    queryFn: async (): Promise<Provider[]> => {
      const { data, error: queryError } = await supabase
        .from("pix_providers")
        .select("id, name, kind, enabled, api_url, api_key, webhook_url, notes")
        .order("created_at", { ascending: true });
      if (queryError) throw queryError;
      return (data ?? []) as Provider[];
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const name = form.name.trim();
      if (name.length < 2) throw new Error("Dê um nome para a plataforma (ex: Mercado Pago).");
      if (name.length > 60) throw new Error("Nome muito longo.");
      if (form.api_key.length > 500) throw new Error("Chave muito longa.");
      const { error: insertError } = await supabase.from("pix_providers").insert({
        name,
        kind: form.kind,
        api_url: form.api_url.trim() || null,
        api_key: form.api_key.trim() || null,
        webhook_url: form.webhook_url.trim() || null,
        notes: form.notes.trim() || null,
      });
      if (insertError) throw insertError;
    },
    onSuccess: () => {
      setForm(emptyForm);
      setError(null);
      setMessage("Plataforma cadastrada.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "providers"] });
    },
    onError: (err) => {
      setMessage(null);
      setError(err instanceof Error ? err.message : "Não foi possível salvar.");
    },
  });

  const toggle = useMutation({
    mutationFn: async (provider: Provider) => {
      const { error: updateError } = await supabase
        .from("pix_providers")
        .update({ enabled: !provider.enabled })
        .eq("id", provider.id);
      if (updateError) throw updateError;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["admin", "providers"] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error: deleteError } = await supabase.from("pix_providers").delete().eq("id", id);
      if (deleteError) throw deleteError;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["admin", "providers"] }),
  });

  const list = providers.data ?? [];

  return (
    <div className="space-y-8">
      <section>
        <p className="text-[11px] font-bold uppercase text-brand">Conversão e pagamentos</p>
        <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Checkout e Pix</h1>
        <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">Controle o rastreamento de vendas e as formas de pagamento oferecidas na loja.</p>
      </section>
      <TikTokPixelCard />

      <section className="admin-card p-5">
        <div className="flex items-center gap-2"><ShieldCheck className="size-4 text-success" /><h2 className="text-base font-bold">Como o checkout está hoje</h2></div>
        <ul className="mt-2 space-y-1 text-[13px] text-muted-foreground">
          <li>• Pix é a única forma de pagamento liberada.</li>
          <li>• Cartão e boleto aparecem, mas mostram o aviso de promoção só no Pix.</li>
          <li>• Cada pedido finalizado entra no painel como "Pix gerado".</li>
        </ul>
      </section>

      <StonePixAuditPanel />

      <section className="admin-card p-5">
        <div className="flex items-center gap-2"><CreditCard className="size-4 text-brand" /><h2 className="text-base font-bold">Cadastrar plataforma de Pix</h2></div>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Cadastre aqui a plataforma que vai gerar os Pix. Quando você escolher qual usar, eu ligo o
          checkout nela para gerar o QR Code de verdade.
        </p>
        <form
          className="mt-3 grid gap-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate();
          }}
        >
          <label className="text-sm font-medium">
            Nome
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              maxLength={60}
              placeholder="Mercado Pago"
              className="mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-[14px] outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm font-medium">
            Plataforma
            <select
              value={form.kind}
              onChange={(e) => setForm({ ...form, kind: e.target.value })}
              className="mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-[14px] outline-none focus:border-brand"
            >
              {KINDS.map((kind) => (
                <option key={kind.id} value={kind.id}>
                  {kind.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium">
            Chave / token de acesso
            <input
              value={form.api_key}
              onChange={(e) => setForm({ ...form, api_key: e.target.value })}
              maxLength={500}
              placeholder="Cole aqui a chave da plataforma"
              className="mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-[14px] outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm font-medium">
            Endereço da API (opcional)
            <input
              value={form.api_url}
              onChange={(e) => setForm({ ...form, api_url: e.target.value })}
              maxLength={300}
              placeholder="https://api.plataforma.com"
              className="mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-[14px] outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            Observações (opcional)
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              maxLength={300}
              placeholder="Conta usada, taxas, etc."
              className="mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-[14px] outline-none focus:border-brand"
            />
          </label>
          {error && <p className="text-[13px] font-medium text-destructive sm:col-span-2">{error}</p>}
          {message && <p className="text-[13px] font-medium text-foreground sm:col-span-2">{message}</p>}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={save.isPending}
              className="rounded-lg bg-brand px-5 py-2.5 text-[14px] font-bold text-brand-foreground disabled:opacity-70"
            >
              {save.isPending ? "Salvando..." : "Salvar plataforma"}
            </button>
          </div>
        </form>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold">
          Plataformas cadastradas
        </h2>
        {list.length === 0 ? (
             <p className="mt-3 rounded-lg border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            Nenhuma plataforma cadastrada ainda.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {list.map((provider) => (
              <li
                key={provider.id}
                className="admin-card flex items-center gap-3 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold">{provider.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {KINDS.find((k) => k.id === provider.kind)?.label ?? provider.kind}
                    {provider.api_key ? " · chave salva" : " · sem chave"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggle.mutate(provider)}
                  className={`rounded-full px-3 py-1.5 text-[12px] font-bold ${
                    provider.enabled
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {provider.enabled ? "Ativa" : "Desativada"}
                </button>
                <button
                  type="button"
                  onClick={() => remove.mutate(provider.id)}
                  className="rounded-full border border-border px-3 py-1.5 text-[12px] font-semibold"
                >
                  Excluir
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
