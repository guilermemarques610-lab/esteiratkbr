import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { currency } from "@/data/products";
import { markOrderPaid, runEmailQueue, saveTracking } from "@/lib/orders.functions";
import { Mail, PackageCheck, Send } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/emails")({
  head: () => ({ meta: [
    { title: "E-mails e rastreio | Achadinhos para o Celular" },
    { name: "description", content: "Mensagens automáticas, fila de envios e rastreio dos pedidos da loja." },
    { property: "og:title", content: "E-mails e rastreio | Achadinhos para o Celular" },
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
};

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

type QueueRow = {
  id: string;
  to_email: string;
  subject: string;
  send_at: string;
  status: string;
  error: string | null;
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
        .select("id, position, name, subject, body, delay_hours, enabled")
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

  const queue = useQuery({
    queryKey: ["admin", "queue"],
    refetchInterval: 15_000,
    queryFn: async (): Promise<QueueRow[]> => {
      const { data, error } = await supabase
        .from("email_queue")
        .select("id, to_email, subject, send_at, status, error")
        .order("send_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as QueueRow[];
    },
  });

  const salvarTemplate = useMutation({
    mutationFn: async (t: Template) => {
      const { error } = await supabase
        .from("email_templates")
        .update({
          name: t.name,
          subject: t.subject,
          body: t.body,
          delay_hours: t.delay_hours,
          enabled: t.enabled,
        })
        .eq("id", t.id);
      if (error) throw error;
    },
    onSuccess: () => {
      setAviso("Mensagem salva.");
      void qc.invalidateQueries({ queryKey: ["admin", "templates"] });
    },
    onError: (e: Error) => setAviso(e.message),
  });

  const marcarPago = useServerFn(markOrderPaid);
  const gravarRastreio = useServerFn(saveTracking);
  const rodarFila = useServerFn(runEmailQueue);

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

  const disparar = useMutation({
    mutationFn: () => rodarFila({}),
    onSuccess: (res) => {
      setAviso(
        res.falhas > 0
          ? `${res.enviados} enviados, ${res.falhas} com problema: ${res.detalhes.join(" ")}`
          : `${res.enviados} e-mail(s) enviado(s).`,
      );
      void qc.invalidateQueries({ queryKey: ["admin", "queue"] });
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

      <section>
        <h2 className="flex items-center gap-2 font-display text-lg font-bold"><Mail className="size-4 text-brand" />Mensagens automáticas</h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Cada mensagem sai depois do tempo que você definir, contando do momento em que o
          pagamento é confirmado. Use os campos:{" "}
          {CAMPOS.map(([tag, desc]) => `${tag} = ${desc}`).join(" · ")}
        </p>

        <div className="mt-3 space-y-3">
          {(templates.data ?? []).map((t) => (
            <TemplateCard
              key={t.id}
              template={t}
              onSave={(next) => salvarTemplate.mutate(next)}
              saving={salvarTemplate.isPending}
            />
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold"><Send className="size-4 text-brand" />Fila de envios</h2>
          <button
            type="button"
            onClick={() => disparar.mutate()}
            disabled={disparar.isPending}
            className="rounded-lg bg-brand px-3 py-2 text-[12px] font-bold text-brand-foreground disabled:opacity-60"
          >
            {disparar.isPending ? "Enviando..." : "Enviar agora os vencidos"}
          </button>
        </div>
        {(queue.data ?? []).length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            Nada na fila. Assim que um pagamento for confirmado, as mensagens aparecem aqui.
          </p>
        ) : (
          <div className="mt-3 overflow-hidden rounded-xl border border-border bg-background">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-muted/60 text-[11px] uppercase text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Para</th>
                  <th className="px-3 py-2">Assunto</th>
                  <th className="px-3 py-2">Sai em</th>
                  <th className="px-3 py-2">Situação</th>
                </tr>
              </thead>
              <tbody>
                {(queue.data ?? []).map((row) => (
                  <tr key={row.id} className="border-t border-border">
                    <td className="px-3 py-2">{row.to_email}</td>
                    <td className="px-3 py-2">{row.subject}</td>
                    <td className="px-3 py-2 tabular-nums">
                      {new Date(row.send_at).toLocaleString("pt-BR")}
                    </td>
                    <td className="px-3 py-2">
                      {row.status === "enviado" ? "Enviado" : row.error ? "Aguardando" : "Pendente"}
                      {row.error && (
                        <span className="block text-[11px] text-muted-foreground">{row.error}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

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
    </div>
  );
}

function TemplateCard({
  template,
  onSave,
  saving,
}: {
  template: Template;
  onSave: (t: Template) => void;
  saving: boolean;
}) {
  const [draft, setDraft] = useState(template);
  return (
    <article className="admin-card p-5">
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="flex-1 rounded-lg border border-input px-3 py-2 text-[13px] font-semibold"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
        <label className="flex items-center gap-2 text-[12px]">
          Enviar após
          <input
            type="number"
            min={0}
            step={0.5}
            className="w-20 rounded-lg border border-input px-2 py-1.5 text-[13px] tabular-nums"
            value={draft.delay_hours}
            onChange={(e) => setDraft({ ...draft, delay_hours: Number(e.target.value) })}
          />
          horas
        </label>
        <label className="flex items-center gap-2 text-[12px]">
          <input
            type="checkbox"
            checked={draft.enabled}
            onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
          />
          Ativa
        </label>
      </div>
      <input
        className="mt-3 w-full rounded-lg border border-input px-3 py-2 text-[13px]"
        placeholder="Assunto do e-mail"
        value={draft.subject}
        onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
      />
      <textarea
        className="mt-2 h-40 w-full rounded-lg border border-input px-3 py-2 text-[13px] leading-relaxed"
        value={draft.body}
        onChange={(e) => setDraft({ ...draft, body: e.target.value })}
      />
      <button
        type="button"
        onClick={() => onSave(draft)}
        disabled={saving}
        className="mt-2 rounded-lg bg-brand px-4 py-2 text-[12px] font-bold text-brand-foreground disabled:opacity-60"
      >
        Salvar mensagem
      </button>
    </article>
  );
}

function OrderCard({
  order,
  onPay,
  onTrack,
  busy,
}: {
  order: OrderRow;
  onPay: () => void;
  onTrack: (code: string, url: string) => void;
  busy: boolean;
}) {
  const [code, setCode] = useState(order.tracking_code ?? "");
  const [url, setUrl] = useState(order.tracking_url ?? "");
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
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          className="min-w-[160px] flex-1 rounded-lg border border-input px-3 py-2 text-[13px]"
          placeholder="Código de rastreio"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <input
          className="min-w-[200px] flex-1 rounded-lg border border-input px-3 py-2 text-[13px]"
          placeholder="Link de acompanhamento"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button
          type="button"
          onClick={() => onTrack(code, url)}
          disabled={busy}
          className="rounded-lg border border-border px-4 py-2 text-[12px] font-bold disabled:opacity-60"
        >
          Salvar rastreio
        </button>
      </div>
    </article>
  );
}
