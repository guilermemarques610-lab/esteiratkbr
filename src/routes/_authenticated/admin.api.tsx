import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  deletePaymentApi,
  listPaymentApis,
  savePaymentApi,
  togglePaymentApi,
} from "@/lib/payments.functions";

export const Route = createFileRoute("/_authenticated/admin/api")({
  head: () => ({
    meta: [
      { title: "API de pagamentos | Painel da loja" },
      { name: "description", content: "Cadastre as APIs de pagamento usadas pelo checkout da loja." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "API de pagamentos" },
      { property: "og:description", content: "Chaves das APIs de pagamento guardadas com segurança." },
    ],
  }),
  component: AdminApiPagamentos,
});

const PROVIDERS = [
  { id: "ironpay", label: "Iron Pay" },
  { id: "speedpag", label: "Speed Pag" },
  { id: "mercadopago", label: "Mercado Pago" },
  { id: "asaas", label: "Asaas" },
  { id: "pushinpay", label: "PushinPay" },
  { id: "custom", label: "Outra API" },
];

const emptyForm = {
  name: "",
  provider: "ironpay",
  environment: "producao",
  api_url: "",
  public_key: "",
  secret_key: "",
  webhook_url: "",
  notes: "",
};

const field =
  "mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-[14px] text-foreground outline-none placeholder:text-muted-foreground/70 focus:border-brand";

function AdminApiPagamentos() {
  const queryClient = useQueryClient();
  const listFn = useServerFn(listPaymentApis);
  const saveFn = useServerFn(savePaymentApi);
  const toggleFn = useServerFn(togglePaymentApi);
  const deleteFn = useServerFn(deletePaymentApi);

  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apis = useQuery({
    queryKey: ["admin", "payment-apis"],
    queryFn: () => listFn({ data: undefined as never }),
  });

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: ["admin", "payment-apis"] });

  const save = useMutation({
    mutationFn: () => saveFn({ data: form }),
    onSuccess: () => {
      setForm(emptyForm);
      setError(null);
      setMessage("API de pagamento cadastrada. A chave secreta ficou guardada no servidor.");
      invalidate();
    },
    onError: (err) => {
      setMessage(null);
      setError(err instanceof Error ? err.message : "Não foi possível salvar a API.");
    },
  });

  const toggle = useMutation({
    mutationFn: (input: { id: string; enabled: boolean }) => toggleFn({ data: input }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: invalidate,
  });

  const list = apis.data ?? [];
  const webhookUrl =
    (typeof window === "undefined" ? "" : window.location.origin) +
    "/api/public/webhooks/speedpag";

  return (
    <div className="space-y-6">
      <section className="admin-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">API de pagamentos</h2>
            <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">
              Cadastre aqui as APIs que vão cobrar de verdade (Iron Pay, Speed Pag e outras). A chave
              secreta é guardada só no servidor e nunca aparece de volta na tela.
            </p>
          </div>
          <span className="rounded-full border border-border bg-muted/50 px-3 py-1 text-[11px] font-semibold text-muted-foreground">
            {list.length} cadastrada{list.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="mt-4 rounded-xl border border-border bg-muted/30 p-4 text-[13px]">
          <p className="font-semibold">Speed Pag já está integrada ao checkout</p>
          <p className="mt-1 text-muted-foreground">
            Cadastre a chave pública e a chave secreta da Speed Pag e deixe a API ativa: o checkout
            passa a gerar o Pix de verdade (QR Code e copia e cola) e confirma o pagamento sozinho.
            Cole o endereço abaixo no campo de aviso de pagamento (postback) da Speed Pag.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="break-all rounded-lg bg-background/60 px-2.5 py-1.5 text-[12px]">
              {webhookUrl}
            </code>
            <button
              type="button"
              onClick={() => setForm({ ...form, provider: "speedpag", webhook_url: webhookUrl })}
              className="rounded-full border border-border px-3 py-1.5 text-[12px] font-semibold"
            >
              Usar este endereço
            </button>
          </div>
        </div>


        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!save.isPending) save.mutate();
          }}
        >
          <label className="text-sm font-medium">
            Nome
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              maxLength={60}
              placeholder="Iron Pay"
              className={field}
            />
          </label>
          <label className="text-sm font-medium">
            Plataforma
            <select
              value={form.provider}
              onChange={(e) => setForm({ ...form, provider: e.target.value })}
              className={field}
            >
              {PROVIDERS.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium">
            Ambiente
            <select
              value={form.environment}
              onChange={(e) => setForm({ ...form, environment: e.target.value })}
              className={field}
            >
              <option value="producao">Produção (cobra de verdade)</option>
              <option value="sandbox">Teste (sandbox)</option>
            </select>
          </label>
          <label className="text-sm font-medium">
            Endereço da API (opcional)
            <input
              value={form.api_url}
              onChange={(e) => setForm({ ...form, api_url: e.target.value })}
              maxLength={300}
              placeholder="https://api.ironpay.com"
              className={field}
            />
          </label>
          <label className="text-sm font-medium">
            Chave pública / client id
            <input
              value={form.public_key}
              onChange={(e) => setForm({ ...form, public_key: e.target.value })}
              maxLength={500}
              placeholder="Cole a chave pública"
              className={field}
            />
          </label>
          <label className="text-sm font-medium">
            Chave secreta / token
            <input
              value={form.secret_key}
              onChange={(e) => setForm({ ...form, secret_key: e.target.value })}
              type="password"
              maxLength={500}
              placeholder="Cole a chave secreta"
              className={field}
            />
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            Endereço de aviso de pagamento (webhook)
            <input
              value={form.webhook_url}
              onChange={(e) => setForm({ ...form, webhook_url: e.target.value })}
              maxLength={300}
              placeholder="Deixe em branco que eu configuro na hora de ligar o Pix real"
              className={field}
            />
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            Observações (opcional)
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              maxLength={300}
              placeholder="Conta usada, taxas, prazo de repasse..."
              className={field}
            />
          </label>
          {error && <p className="text-[13px] font-medium text-destructive sm:col-span-2">{error}</p>}
          {message && <p className="text-[13px] font-medium text-brand sm:col-span-2">{message}</p>}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={save.isPending}
              className="rounded-full bg-brand px-5 py-2.5 text-[14px] font-bold text-brand-foreground disabled:opacity-60"
            >
              {save.isPending ? "Salvando..." : "Salvar API de pagamento"}
            </button>
          </div>
        </form>
      </section>

      <section>
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
          APIs cadastradas
        </h2>
        {apis.isLoading ? (
          <p className="mt-3 admin-card p-6 text-center text-[13px] text-muted-foreground">
            Carregando...
          </p>
        ) : list.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            Nenhuma API cadastrada ainda. Assim que você colar as chaves, eu ligo o checkout nelas.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {list.map((api) => (
              <li key={api.id} className="admin-card flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold">{api.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {PROVIDERS.find((p) => p.id === api.provider)?.label ?? api.provider}
                    {" · "}
                    {api.environment === "sandbox" ? "teste" : "produção"}
                    {api.hasSecret ? " · chave secreta salva" : " · sem chave secreta"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggle.mutate({ id: api.id, enabled: !api.enabled })}
                  className={`rounded-full px-3 py-1.5 text-[12px] font-bold ${
                    api.enabled
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {api.enabled ? "Ativa" : "Desativada"}
                </button>
                <button
                  type="button"
                  onClick={() => remove.mutate(api.id)}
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
