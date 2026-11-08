import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { currency } from "@/data/products";
import { markOrderPaid, saveTracking } from "@/lib/orders.functions";
import { Eye, EyeOff, Mail, MousePointerClick, PackageCheck, Plus, RotateCcw, Send } from "lucide-react";
import { EMAIL_STATUS_LABEL, emailEngagement, type EmailSendRow } from "@/lib/order-email-engagement";
import { summarizeOrderItems } from "@/lib/order-item-summary";
import { ShipmentEditor } from "@/components/admin/ShipmentEditor";
import { resendOrderEmail, testActiveOrderEmail } from "@/lib/order-email.functions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/admin/emails")({
  head: () => ({ meta: [
    { title: "E-mails e rastreio | Lar Achadinhos" },
    { name: "description", content: "Mensagens automáticas, fila de envios e rastreio dos pedidos da loja." },
    { property: "og:title", content: "E-mails e rastreio | Lar Achadinhos" },
    { property: "og:description", content: "Gerencie mensagens automáticas e rastreio dos pedidos." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminEmails,
});

type Template = {
  id: string;
  position: number;
  name: string;
  subject: string;
  body: string;
  delay_hours: number;
  enabled: boolean;
  product_id: string | null;
  sender_name: string;
  sender_email: string | null;
  reply_to: string | null;
  title: string;
  highlight: string;
  button_text: string;
  accent_color: string;
  button_url: string;
  alt_link_text: string;
  signature: string;
  is_default: boolean;
};

const TEMPLATE_COLS =
  "id, position, name, subject, body, delay_hours, enabled, product_id, sender_name, sender_email, reply_to, title, highlight, button_text, accent_color, button_url, alt_link_text, signature, is_default";

const NOVO: Omit<Template, "id" | "position"> = {
  name: "Novo modelo",
  subject: "Seu pedido {{pedido}} foi confirmado",
  body: "Obrigado pela sua compra!\n\nRecebemos o pagamento do seu pedido ({{itens}}) no valor de {{valor}}.\n\nAssim que for enviado, você recebe o código de rastreio: {{rastreio}}.",
  delay_hours: 0,
  enabled: false,
  product_id: null,
  sender_name: "Lar Achadinhos",
  sender_email: null,
  reply_to: null,
  title: "Pagamento confirmado!",
  highlight: "Oi {{nome}}, seu pedido já está sendo preparado.",
  button_text: "Acompanhar meu pedido",
  accent_color: "#f26522",
  button_url: "",
  alt_link_text: "",
  signature: "Atendimento Lar Achadinhos",
  is_default: false,
};

const EXEMPLO: Record<string, string> = {
  "{{nome}}": "Maria",
  "{{pedido}}": "a1b2c3d4",
  "{{valor}}": "R$ 105,40",
  "{{itens}}": "Esteira elétrica x1",
  "{{rastreio}}": "BR123456789BR",
  "{{link_rastreio}}": "https://rastreio.exemplo.com",
};
const fill = (s: string) => Object.entries(EXEMPLO).reduce((acc, [k, v]) => acc.split(k).join(v), s ?? "");

type OrderRow = {
  id: string;
  status: string;
  amount: number;
  created_at: string;
  email: string | null;
  tracking_code: string | null;
  tracking_url: string | null;
  customer: Record<string, unknown> | null;
};

type SendRow = EmailSendRow & {
  id: string;
  order_id: string | null;
  recipient: string;
  is_test: boolean;
  error: string | null;
  created_at: string;
  pix_orders: { amount: number; items: unknown; customer: unknown } | null;
};

const CAMPOS = [
  ["{{nome}}", "nome da cliente"],
  ["{{pedido}}", "número do pedido"],
  ["{{valor}}", "valor pago"],
  ["{{itens}}", "itens comprados"],
  ["{{rastreio}}", "código de rastreio"],
  ["{{link_rastreio}}", "link de acompanhamento"],
];

function AdminEmails() {
  const qc = useQueryClient();
  const [aviso, setAviso] = useState<string | null>(null);

  const templates = useQuery({
    queryKey: ["admin", "templates"],
    queryFn: async (): Promise<Template[]> => {
      const { data, error } = await supabase
        .from("email_templates")
        .select(TEMPLATE_COLS)
        .order("position", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Template[];
    },
  });

  const orders = useQuery({
    queryKey: ["admin", "orders", "emails"],
    refetchInterval: 15_000,
    queryFn: async (): Promise<OrderRow[]> => {
      const { data, error } = await supabase
        .from("pix_orders")
        .select("id, status, amount, created_at, email, tracking_code, tracking_url, customer")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as OrderRow[];
    },
  });

  const sends = useQuery({
    queryKey: ["admin", "email-sends"],
    refetchInterval: 15_000,
    queryFn: async (): Promise<SendRow[]> => {
      const { data, error } = await supabase
        .from("order_email_sends")
        .select("id, order_id, recipient, is_test, status, error, tracking_enabled, created_at, open_count, first_opened_at, last_opened_at, click_count, first_clicked_at, pix_orders(amount, items, customer)")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as SendRow[];
    },
  });

  const [aba, setAba] = useState<"modelos" | "historico" | "rastreio">("modelos");
  const [selId, setSelId] = useState<string | null>(null);
  const lista = templates.data ?? [];
  const selecionado = lista.find((t) => t.id === selId) ?? lista[0] ?? null;

  const salvarTemplate = useMutation({
    mutationFn: async (t: Template) => {
      const { id, position: _p, ...rest } = t;
      void _p;
      if (rest.is_default) {
        await supabase.from("email_templates").update({ is_default: false }).neq("id", id);
      }
      const { error } = await supabase.from("email_templates").update(rest).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setAviso("Modelo salvo.");
      void qc.invalidateQueries({ queryKey: ["admin", "templates"] });
    },
    onError: (e: Error) => setAviso(e.message),
  });

  const criarTemplate = useMutation({
    mutationFn: async () => {
      const position = lista.reduce((m, t) => Math.max(m, t.position), 0) + 1;
      const { data, error } = await supabase
        .from("email_templates")
        .insert({ ...NOVO, position })
        .select("id")
        .single();
      if (error) throw error;
      return data.id as string;
    },
    onSuccess: (id) => {
      setSelId(id);
      void qc.invalidateQueries({ queryKey: ["admin", "templates"] });
    },
    onError: (e: Error) => setAviso(e.message),
  });

  const excluirTemplate = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("email_templates").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setSelId(null);
      setAviso("Modelo excluído.");
      void qc.invalidateQueries({ queryKey: ["admin", "templates"] });
    },
    onError: (e: Error) => setAviso(e.message),
  });

  const marcarPago = useServerFn(markOrderPaid);
  const gravarRastreio = useServerFn(saveTracking);
  const sendTest = useServerFn(testActiveOrderEmail);
  const testEmail = useMutation({
    mutationFn: (templateId: string) => sendTest({ data: { templateId, eventId: crypto.randomUUID() } }),
    onSuccess: result => {
      setAviso(result.sent ? "E-mail de teste aceito para envio a guilermemarques610@gmail.com." : "Este destinatário está bloqueado para e-mails; o envio foi respeitado.");
      void qc.invalidateQueries({ queryKey: ["admin", "email-sends"] });
    },
    onError: (error: Error) => setAviso(error.message),
  });

  const resend = useServerFn(resendOrderEmail);
  const resendEmail = useMutation({
    mutationFn: (input: { orderId: string; eventId: string }) => resend({ data: input }),
    onSuccess: result => {
      const messages: Record<string, string> = {
        recipient_suppressed: "Não reenviado: este endereço está bloqueado para e-mails.",
        payment_not_verified: "Não reenviado: o pagamento deste pedido ainda não está confirmado.",
        missing_email: "Não reenviado: este pedido não tem e-mail cadastrado.",
        no_active_immediate_model: "Não reenviado: ative um modelo imediato para este produto.",
      };
      setAviso(result.sent ? "E-mail reenviado para o comprador." : messages[result.reason ?? ""] ?? "O e-mail não foi reenviado.");
    },
    onError: (error: Error) => setAviso(`Não foi possível reenviar: ${error.message}`),
    onSettled: () => void qc.invalidateQueries({ queryKey: ["admin", "email-sends"] }),
  });

  const pagar = useMutation({
    mutationFn: (orderId: string) => marcarPago({ data: { orderId } }),
    onSuccess: (res) => {
      setAviso(
        res.tiktok.sent
          ? "Pedido marcado como pago e compra enviada ao TikTok."
          : `Pedido marcado como pago. TikTok: ${res.tiktok.detail}`,
      );
      void qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e: Error) => setAviso(e.message),
  });

  const rastrear = useMutation({
    mutationFn: (v: { orderId: string; code: string; url: string }) =>
      gravarRastreio({ data: v }),
    onSuccess: () => {
      setAviso("Rastreio salvo e aplicado nos e-mails que ainda vão sair.");
      void qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e: Error) => setAviso(e.message),
  });

  return (
    <div className="space-y-8">
      <section>
        <p className="text-[11px] font-bold uppercase text-brand">Relacionamento pós-venda</p>
        <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">E-mails e rastreio</h1>
        <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">Organize mensagens automáticas, acompanhe a fila e atualize cada pedido.</p>
      </section>
      {aviso && (
        <p className="rounded-xl border border-brand bg-brand/5 p-3 text-[13px]">{aviso}</p>
      )}

      <div className="inline-flex flex-wrap gap-1 rounded-xl bg-muted p-1">
        {([
          ["modelos", "Modelos & preview"],
          ["historico", `Histórico (${(sends.data ?? []).length})`],
          ["rastreio", "Pedidos e rastreio"],
        ] as const).map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setAba(k)}
            className={`rounded-lg px-3 py-1.5 text-[12px] font-bold ${aba === k ? "bg-background shadow-sm" : "text-muted-foreground"}`}
          >
            {l}
          </button>
        ))}
      </div>

      {aba === "modelos" && (
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" disabled={!selecionado?.enabled || testEmail.isPending}
            onClick={() => { if (selecionado) testEmail.mutate(selecionado.id); }}><Send className="size-3.5" />{testEmail.isPending ? "Enviando teste…" : "Enviar teste do modelo"}</Button>
          <button
            type="button"
            onClick={() => criarTemplate.mutate()}
            disabled={criarTemplate.isPending}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-[12px] font-bold disabled:opacity-60"
          >
            <Plus className="size-3.5" /> Novo modelo
          </button>
          {lista.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelId(t.id)}
              className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold ${selecionado?.id === t.id ? "bg-brand text-brand-foreground" : "border border-border"}`}
            >
              <Mail className="mr-1 inline size-3" />
              {t.name}
              {!t.enabled && " (inativo)"}
            </button>
          ))}
        </div>
        <p className="text-[12px] text-muted-foreground">
          Cada modelo sai depois do tempo definido, contando da confirmação do pagamento. Campos:{" "}
          {CAMPOS.map(([tag, desc]) => `${tag} = ${desc}`).join(" · ")}
        </p>
        {selecionado ? (
          <TemplateEditor
            key={selecionado.id}
            template={selecionado}
            onSave={(next) => salvarTemplate.mutate(next)}
            onDelete={() => {
              if (confirm("Excluir este modelo?")) excluirTemplate.mutate(selecionado.id);
            }}
            saving={salvarTemplate.isPending}
          />
        ) : (
          <p className="rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            Nenhum modelo ainda. Clique em “Novo modelo”.
          </p>
        )}
      </section>
      )}

      {aba === "historico" && (
        <EmailHistory
          rows={sends.data ?? []}
          loading={sends.isLoading}
          resendingOrderId={resendEmail.isPending ? resendEmail.variables?.orderId ?? null : null}
          onResend={orderId => resendEmail.mutate({ orderId, eventId: crypto.randomUUID() })}
        />
      )}

      {aba === "rastreio" && (
      <section>
        <h2 className="flex items-center gap-2 font-display text-lg font-bold"><PackageCheck className="size-4 text-brand" />Pedidos e rastreio</h2>
        <div className="mt-3 space-y-3">
          {(orders.data ?? []).map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onPay={() => pagar.mutate(order.id)}
              onTrack={(code, url) => rastrear.mutate({ orderId: order.id, code, url })}
              busy={pagar.isPending || rastrear.isPending}
            />
          ))}
          {(orders.data ?? []).length === 0 && (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
              Nenhum pedido ainda.
            </p>
          )}
        </div>
      </section>
      )}
    </div>
  );
}

const SP_DATE = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const fmtDate = (iso: string | null) => (iso ? SP_DATE.format(new Date(iso)) : "");
const asRecord = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

const STATUS_TONE: Record<string, string> = {
  enviado: "bg-success/15 text-success",
  enviando: "bg-muted text-muted-foreground",
  bloqueado: "bg-muted text-foreground",
  erro: "bg-destructive/10 text-destructive",
  voltou: "bg-destructive/10 text-destructive",
  reclamou: "bg-destructive/10 text-destructive",
};

function EmailHistory({ rows, loading, resendingOrderId, onResend }: {
  rows: SendRow[];
  loading: boolean;
  resendingOrderId: string | null;
  onResend: (orderId: string) => void;
}) {
  return (
    <section className="space-y-2">
      <div className="overflow-x-auto rounded-xl border border-border bg-background">
        <table className="w-full min-w-[940px] text-left text-[12px]">
          <thead className="bg-muted/60 text-[12px] font-bold text-foreground">
            <tr>
              <th className="px-3 py-3">Data</th>
              <th className="px-3 py-3">Comprador</th>
              <th className="px-3 py-3">Produto</th>
              <th className="px-3 py-3">Venda</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Erro</th>
              <th className="px-3 py-3">Aberturas</th>
              <th className="px-3 py-3">Ações</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-center text-[13px] text-muted-foreground">
                  {loading ? "Carregando…" : "Nenhum envio registrado ainda."}
                </td>
              </tr>
            )}
            {rows.map((row) => {
              const order = row.pix_orders;
              const customer = asRecord(order?.customer);
              const nome = typeof customer["nome"] === "string" ? customer["nome"] : "";
              return (
                <tr key={row.id} className="border-t border-border align-top" data-email-send>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums">{fmtDate(row.created_at)}</td>
                  <td className="px-3 py-3">
                    <span className="block font-semibold">{row.is_test ? "Teste do modelo" : nome || "—"}</span>
                    <span className="block text-[11px] text-muted-foreground">{row.recipient}</span>
                  </td>
                  <td className="max-w-[200px] px-3 py-3">{row.is_test ? "—" : summarizeOrderItems(order?.items) || "—"}</td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums">{order ? currency(Number(order.amount || 0)) : "—"}</td>
                  <td className="px-3 py-3">
                    <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS_TONE[row.status] ?? "bg-muted"}`}>
                      {EMAIL_STATUS_LABEL[row.status] ?? row.status}
                    </span>
                  </td>
                  <td className="max-w-[220px] px-3 py-3 text-[11px] text-muted-foreground">{row.error || "—"}</td>
                  <td className="whitespace-nowrap px-3 py-3"><Abertura row={row} /></td>
                  <td className="px-3 py-3">
                    {!row.is_test && row.order_id ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 whitespace-nowrap px-2.5 text-[11px]"
                        disabled={resendingOrderId !== null}
                        aria-label={`Reenviar e-mail para ${nome || row.recipient}`}
                        onClick={() => onResend(row.order_id!)}
                      >
                        <RotateCcw className="size-3.5" />
                        {resendingOrderId === row.order_id ? "Reenviando…" : "Reenviar"}
                      </Button>
                    ) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-muted-foreground">
        O olho fica verde quando a pessoa abre o e-mail ou toca em “Acompanhar meu pedido”. Se o e-mail dela bloquear imagens, a abertura só aparece quando ela tocar no botão.
      </p>
    </section>
  );
}

function Abertura({ row }: { row: SendRow }) {
  const e = emailEngagement(row);
  if (e.kind === "nao_enviado") return <span className="text-muted-foreground">—</span>;
  if (e.kind === "sem_dados")
    return (
      <span className="inline-flex items-center gap-1.5 text-muted-foreground" title="Enviado antes da contagem de aberturas começar">
        <EyeOff aria-hidden className="size-4" /> Sem dados
      </span>
    );
  if (e.kind === "nao_viu")
    return (
      <span className="inline-flex items-center gap-1.5 text-muted-foreground" data-aberto="nao">
        <EyeOff aria-hidden className="size-4" /> Não viu
      </span>
    );
  return (
    <span className="block" data-aberto="sim">
      <span className="inline-flex items-center gap-1.5 font-bold text-success">
        <Eye aria-hidden className="size-4" /> Viu{e.opens > 1 ? ` · ${e.opens}x` : ""}
      </span>
      {e.lastAt && <span className="block text-[11px] text-muted-foreground">{fmtDate(e.lastAt)}</span>}
      {e.clicked && (
        <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
          <MousePointerClick aria-hidden className="size-3" /> Abriu o rastreio
        </span>
      )}
    </span>
  );
}

function Campo({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <label className={`block ${full ? "sm:col-span-2" : ""}`}>
      <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

const inputCls = "w-full rounded-lg border border-input bg-background px-3 py-2 text-[13px]";

function TemplateEditor({
  template,
  onSave,
  onDelete,
  saving,
}: {
  template: Template;
  onSave: (t: Template) => void;
  onDelete: () => void;
  saving: boolean;
}) {
  const [d, setD] = useState(template);
  const [device, setDevice] = useState<"pc" | "cel">("pc");
  const set = <K extends keyof Template>(k: K, v: Template[K]) => setD((p) => ({ ...p, [k]: v }));
  const txt = (k: keyof Template) => ({
    className: inputCls,
    value: (d[k] as string | null) ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value as never),
  });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <article className="admin-card space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo label="Nome do modelo"><input {...txt("name")} /></Campo>
          <Campo label="ID do produto (opcional)">
            <input {...txt("product_id")} placeholder="vazio = modelo padrão" />
          </Campo>
          <Campo label="Assunto" full><input {...txt("subject")} /></Campo>
          <Campo label="Nome do remetente"><input {...txt("sender_name")} /></Campo>
          <Campo label="E-mail do remetente"><input {...txt("sender_email")} placeholder="contato@seudominio.com" /></Campo>
          <Campo label="Responder para (reply-to)" full><input {...txt("reply_to")} placeholder="seu-email@exemplo.com" /></Campo>
          <Campo label="Título" full><input {...txt("title")} /></Campo>
          <Campo label="Frase de destaque" full><input {...txt("highlight")} /></Campo>
          <Campo label="Texto do e-mail (use {{nome}}, {{pedido}}, {{itens}}, {{rastreio}})" full>
            <textarea {...txt("body")} rows={6} />
          </Campo>
          <Campo label="Texto do botão"><input {...txt("button_text")} /></Campo>
          <Campo label="Cor de destaque">
            <input
              type="color"
              className="h-[38px] w-full cursor-pointer rounded-lg border border-input bg-background p-1"
              value={d.accent_color}
              onChange={(e) => set("accent_color", e.target.value)}
            />
          </Campo>
          <Campo label="Link do botão (use {{link_rastreio}} para o rastreio)" full>
            <input {...txt("button_url")} placeholder="https://..." />
          </Campo>
          <Campo label="Texto do link alternativo" full><input {...txt("alt_link_text")} /></Campo>
          <Campo label="Assinatura" full><textarea {...txt("signature")} rows={2} /></Campo>
          <Campo label="Enviar após (horas da confirmação do pagamento)">
            <input
              type="number"
              min={0}
              step={0.5}
              className={inputCls}
              value={d.delay_hours}
              onChange={(e) => set("delay_hours", Number(e.target.value))}
            />
          </Campo>
        </div>
        <div className="flex flex-wrap gap-5 text-[12px]">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={d.enabled} onChange={(e) => set("enabled", e.target.checked)} /> Ativo
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={d.is_default} onChange={(e) => set("is_default", e.target.checked)} /> Modelo padrão
          </label>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={() => onSave(d)}
            disabled={saving}
            className="rounded-lg bg-brand px-4 py-2 text-[12px] font-bold text-brand-foreground disabled:opacity-60"
          >
            {saving ? "Salvando..." : "Salvar modelo"}
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="rounded-lg border border-border px-4 py-2 text-[12px] font-bold text-destructive"
          >
            Excluir
          </button>
        </div>
      </article>

      <article className="admin-card h-fit p-4 lg:sticky lg:top-4">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{fill(d.subject)}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {d.sender_name} &lt;{d.sender_email || "seu domínio de e-mail"}&gt;
            </p>
          </div>
          <div className="flex shrink-0 gap-1">
            {([["pc", "Computador"], ["cel", "Celular"]] as const).map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setDevice(k)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${device === k ? "bg-foreground text-background" : "border border-border"}`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <EmailPreview d={d} narrow={device === "cel"} />
      </article>
    </div>
  );
}

/* Prévia do e-mail: cores fixas de propósito, porque o e-mail real sempre tem fundo branco. */
function EmailPreview({ d, narrow }: { d: Template; narrow: boolean }) {
  return (
    <div className="rounded-lg p-4" style={{ background: "#f4f4f5" }}>
      <div className="mx-auto" style={{ maxWidth: narrow ? 340 : 560, background: "#ffffff", color: "#18181b", fontFamily: "Arial, sans-serif" }}>
        <div style={{ padding: 24 }}>
          {d.title && <h2 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 10px" }}>{fill(d.title)}</h2>}
          {d.highlight && <p style={{ fontSize: 14, fontWeight: 700, margin: "0 0 16px" }}>{fill(d.highlight)}</p>}
          {fill(d.body).split(/\n{2,}/).map((p, i) => (
            <p key={i} style={{ fontSize: 14, lineHeight: 1.6, margin: "0 0 12px", whiteSpace: "pre-line" }}>{p}</p>
          ))}
          {d.button_text && (
            <div style={{ marginTop: 20, background: d.accent_color, color: "#ffffff", textAlign: "center", padding: "12px 16px", borderRadius: 4, fontWeight: 700, fontSize: 14 }}>
              {fill(d.button_text)}
            </div>
          )}
          {d.alt_link_text && (
            <p style={{ fontSize: 12, color: "#71717a", marginTop: 12 }}>
              {fill(d.alt_link_text)} <span style={{ color: d.accent_color }}>{fill(d.button_url) || "link"}</span>
            </p>
          )}
        </div>
        {d.signature && (
          <div style={{ borderTop: "1px solid #e4e4e7", padding: "16px 24px", fontSize: 12, color: "#52525b", whiteSpace: "pre-line" }}>
            {fill(d.signature)}
          </div>
        )}
      </div>
      <p className="mx-auto mt-3 text-center" style={{ maxWidth: 420, fontSize: 11, color: "#a1a1aa" }}>
        Você recebeu este e-mail porque fez uma compra na Lar Achadinhos.
      </p>
    </div>
  );
}

function OrderCard({
  order,
  onPay,
  busy,
}: {
  order: OrderRow;
  onPay: () => void;
  onTrack: (code: string, url: string) => void;
  busy: boolean;
}) {
  const nome = (order.customer?.["nome"] as string | undefined) ?? "Visitante";
  const email = order.email ?? (order.customer?.["email"] as string | undefined) ?? "sem e-mail";

  return (
    <article className="admin-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-semibold">
            {nome} · {currency(Number(order.amount || 0))}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {email} · {new Date(order.created_at).toLocaleString("pt-BR")}
          </p>
        </div>
        {order.status === "pago" ? (
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-600">
            Pago
          </span>
        ) : (
          <button
            type="button"
            onClick={onPay}
            disabled={busy}
            className="rounded-lg bg-brand px-3 py-1.5 text-[12px] font-bold text-brand-foreground disabled:opacity-60"
          >
            Confirmar pagamento
          </button>
        )}
      </div>
      <ShipmentEditor orderId={order.id} />
    </article>
  );
}
