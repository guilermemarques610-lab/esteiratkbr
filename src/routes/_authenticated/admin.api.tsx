import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ativarSpeedpag,
  getSpeedpagConfig,
  removerSpeedpag,
  salvarSpeedpag,
  testarSpeedpag,
  type TesteSpeedpag,
} from "@/lib/speedpag.functions";
import { KeyRound, Radio, ShieldCheck, Zap } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/api")({
  head: () => ({
    meta: [
      { title: "Speed Pag | Painel da loja" },
      {
        name: "description",
        content: "Chaves da Speed Pag, teste de conexão e Pix real no checkout da loja.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Speed Pag" },
      { property: "og:description", content: "Configure o Pix real da loja com a Speed Pag." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminSpeedpag,
});

const field =
  "mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-[14px] text-foreground outline-none placeholder:text-muted-foreground/70 focus:border-brand";

const money = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function AdminSpeedpag() {
  const queryClient = useQueryClient();
  const getFn = useServerFn(getSpeedpagConfig);
  const salvarFn = useServerFn(salvarSpeedpag);
  const ativarFn = useServerFn(ativarSpeedpag);
  const removerFn = useServerFn(removerSpeedpag);
  const testarFn = useServerFn(testarSpeedpag);

  const config = useQuery({
    queryKey: ["admin", "speedpag"],
    queryFn: () => getFn({ data: undefined as never }),
  });

  const [form, setForm] = useState({
    chavePublica: "",
    chaveSecreta: "",
    ambiente: "producao",
    apiUrl: "https://api.speedpag.com.br/v1",
    webhookUrl: "",
    observacoes: "",
  });
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [teste, setTeste] = useState<TesteSpeedpag | null>(null);

  const webhookPadrao =
    (typeof window === "undefined" ? "" : window.location.origin) +
    "/api/public/webhooks/speedpag";

  useEffect(() => {
    const data = config.data;
    if (!data) return;
    setForm((current) => ({
      ...current,
      chavePublica: data.chavePublica ?? "",
      ambiente: data.ambiente,
      apiUrl: data.apiUrl,
      webhookUrl: data.webhookUrl ?? "",
      observacoes: data.observacoes ?? "",
    }));
  }, [config.data]);

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: ["admin", "speedpag"] });

  const salvar = useMutation({
    mutationFn: () => salvarFn({ data: form }),
    onSuccess: () => {
      setForm((current) => ({ ...current, chaveSecreta: "" }));
      setErro(null);
      setMensagem("Chaves salvas. A chave secreta ficou guardada só no servidor.");
      invalidate();
    },
    onError: (err) => {
      setMensagem(null);
      setErro(err instanceof Error ? err.message : "Não foi possível salvar as chaves.");
    },
  });

  const ativar = useMutation({
    mutationFn: (ativa: boolean) => ativarFn({ data: { ativa } }),
    onSuccess: invalidate,
  });

  const remover = useMutation({
    mutationFn: () => removerFn({ data: undefined as never }),
    onSuccess: () => {
      setTeste(null);
      setMensagem("Chaves removidas. O checkout voltou ao Pix demonstrativo.");
      invalidate();
    },
  });

  const testar = useMutation({
    mutationFn: () => testarFn({ data: undefined as never }),
    onSuccess: (result) => {
      setTeste(result);
      setErro(null);
      setMensagem(null);
    },
    onError: (err) => {
      setTeste({
        ok: false,
        mensagem: err instanceof Error ? err.message : "Não foi possível testar a conexão.",
      });
    },
  });

  const data = config.data;
  const ativa = Boolean(data?.ativa);

  return (
    <div className="space-y-8">
      <section>
        <p className="text-[11px] font-bold uppercase text-brand">Integração financeira</p>
        <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Speed Pag</h1>
        <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">Gerencie as credenciais, o recebimento de avisos e o Pix real do checkout.</p>
      </section>
      <section className="admin-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2"><Zap className="size-4 text-brand" /><h2 className="text-base font-bold">Pix da loja</h2></div>
            <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">
              Esta aba é só da Speed Pag. Cole a chave pública e a chave secreta (elas ficam no menu
              Integrações da sua conta Speed Pag), teste a conexão e ligue o Pix real do checkout.
            </p>
          </div>
          <span
            className={`rounded-md px-3 py-1 text-[11px] font-bold ${
              ativa
                ? "bg-emerald-500/20 text-emerald-300"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {ativa ? "Pix real ligado" : "Pix demonstrativo"}
          </span>
        </div>

        <div className="mt-5 rounded-lg border border-border bg-muted/30 p-4 text-[13px]">
          <p className="flex items-center gap-2 font-semibold"><Radio className="size-4 text-success" />Aviso de pagamento</p>
          <p className="mt-1 text-muted-foreground">
            Cole este endereço no campo de postback da Speed Pag. Assim que o cliente paga, o pedido
            é confirmado sozinho, os e-mails entram na fila e a compra é enviada ao TikTok.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="break-all rounded-lg bg-background/60 px-2.5 py-1.5 text-[12px]">
              {webhookPadrao}
            </code>
            <button
              type="button"
              onClick={() => setForm({ ...form, webhookUrl: webhookPadrao })}
               className="rounded-lg border border-border px-3 py-1.5 text-[12px] font-semibold"
            >
              Usar este endereço
            </button>
          </div>
        </div>

        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!salvar.isPending) salvar.mutate();
          }}
        >
          <label className="text-sm font-medium sm:col-span-2">
            Chave pública (public key)
            <input
              value={form.chavePublica}
              onChange={(e) => setForm({ ...form, chavePublica: e.target.value })}
              maxLength={500}
              placeholder="Cole a chave pública da Speed Pag"
              className={field}
            />
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            Chave secreta (secret key)
            <input
              value={form.chaveSecreta}
              onChange={(e) => setForm({ ...form, chaveSecreta: e.target.value })}
              type="password"
              maxLength={500}
              autoComplete="new-password"
              placeholder={
                data?.temChaveSecreta
                  ? "Chave secreta salva — deixe em branco para manter"
                  : "Cole a chave secreta da Speed Pag"
              }
              className={field}
            />
          </label>
          <label className="text-sm font-medium">
            Ambiente
            <select
              value={form.ambiente}
              onChange={(e) => setForm({ ...form, ambiente: e.target.value })}
              className={field}
            >
              <option value="producao">Produção (cobra de verdade)</option>
              <option value="sandbox">Teste (sandbox)</option>
            </select>
          </label>
          <label className="text-sm font-medium">
            Endereço da API
            <input
              value={form.apiUrl}
              onChange={(e) => setForm({ ...form, apiUrl: e.target.value })}
              maxLength={300}
              placeholder="https://api.speedpag.com.br/v1"
              className={field}
            />
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            Endereço de aviso de pagamento
            <input
              value={form.webhookUrl}
              onChange={(e) => setForm({ ...form, webhookUrl: e.target.value })}
              maxLength={300}
              placeholder={webhookPadrao}
              className={field}
            />
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            Observações (opcional)
            <input
              value={form.observacoes}
              onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
              maxLength={300}
              placeholder="Conta usada, taxas, prazo de repasse..."
              className={field}
            />
          </label>

          {erro && <p className="text-[13px] font-medium text-destructive sm:col-span-2">{erro}</p>}
          {mensagem && <p className="text-[13px] font-medium text-brand sm:col-span-2">{mensagem}</p>}

          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button
              type="submit"
              disabled={salvar.isPending}
              className="rounded-lg bg-brand px-5 py-2.5 text-[14px] font-bold text-brand-foreground disabled:opacity-60"
            >
              {salvar.isPending ? "Salvando..." : "Salvar chaves"}
            </button>
            <button
              type="button"
              disabled={testar.isPending || !data?.temChaveSecreta}
              onClick={() => testar.mutate()}
              className="rounded-lg border border-border px-5 py-2.5 text-[14px] font-semibold disabled:opacity-50"
            >
              {testar.isPending ? "Testando..." : "Testar conexão"}
            </button>
            {data?.cadastrada && (
              <button
                type="button"
                disabled={ativar.isPending}
                onClick={() => ativar.mutate(!ativa)}
                className={`rounded-lg px-5 py-2.5 text-[14px] font-bold disabled:opacity-60 ${
                  ativa ? "bg-muted text-foreground" : "bg-emerald-500/20 text-emerald-300"
                }`}
              >
                {ativa ? "Desligar Pix real" : "Ligar Pix real"}
              </button>
            )}
            {data?.cadastrada && (
              <button
                type="button"
                disabled={remover.isPending}
                onClick={() => remover.mutate()}
                className="rounded-lg border border-border px-5 py-2.5 text-[14px] font-semibold text-muted-foreground disabled:opacity-60"
              >
                Remover chaves
              </button>
            )}
          </div>
        </form>
      </section>

      {teste && (
        <section
          className={`admin-card p-5 ${
            teste.ok ? "border-emerald-500/40" : "border-destructive/40"
          }`}
        >
           <h2 className="flex items-center gap-2 text-base font-bold"><ShieldCheck className="size-4" />
            {teste.ok ? "Conexão aprovada" : "Conexão não aprovada"}
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">{teste.mensagem}</p>
          {teste.empresa && (
            <ul className="mt-3 grid gap-2 text-[13px] sm:grid-cols-2">
              <li className="rounded-xl border border-border bg-muted/30 px-3 py-2">
                Conta: <strong>{teste.empresa}</strong>
              </li>
              <li className="rounded-xl border border-border bg-muted/30 px-3 py-2">
                Pix na conta: <strong>{teste.pixLiberado ? "liberado" : "não liberado"}</strong>
              </li>
              {typeof teste.saldo === "number" && (
                <li className="rounded-xl border border-border bg-muted/30 px-3 py-2">
                  Saldo disponível: <strong>{money(teste.saldo)}</strong>
                </li>
              )}
              {typeof teste.aLiberar === "number" && (
                <li className="rounded-xl border border-border bg-muted/30 px-3 py-2">
                  A liberar: <strong>{money(teste.aLiberar)}</strong>
                </li>
              )}
              {teste.ipsPermitidos && (
                <li className="rounded-xl border border-border bg-muted/30 px-3 py-2 sm:col-span-2">
                  IPs liberados na Speed Pag: <strong>{teste.ipsPermitidos}</strong>
                </li>
              )}
            </ul>
          )}
        </section>
      )}

      <section className="admin-card p-5 text-[13px] text-muted-foreground">
        <h2 className="flex items-center gap-2 font-display text-base font-bold"><KeyRound className="size-4 text-brand" />Como funciona</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Cole as duas chaves e salve.</li>
          <li>Clique em “Testar conexão” — a Speed Pag confirma a conta e se o Pix está liberado.</li>
          <li>Cole o endereço de aviso de pagamento no painel da Speed Pag.</li>
          <li>
            Clique em “Ligar Pix real”: o checkout passa a gerar QR Code e copia e cola de verdade e
            confirma o pagamento sozinho.
          </li>
        </ol>
      </section>
    </div>
  );
}
