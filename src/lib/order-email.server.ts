import { orderEmailProps, selectOrderEmailModel, type OrderEmailModel } from "./order-email-model";
import { emailTrackingToken } from "./email-tracking-access.server";
import { sendTemplateEmail } from "./email-templates/send-email";
import { emailClickUrl, emailOpenPixelUrl, finishEmailLog, openEmailLog, type EmailLogEntry } from "./order-email-log.server";

type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
const modelColumns = "id,name,enabled,is_default,product_id,delay_hours,subject,body,title,highlight,button_text,button_url,accent_color,signature,alt_link_text,sender_name,reply_to";

export async function loadOrderEmailModel(admin: AdminClient, itemIds: string[]) {
  const { data, error } = await admin.from("email_templates").select(modelColumns).eq("enabled", true).order("position", { ascending: true });
  if (error) throw new Error("Não foi possível consultar o modelo de e-mail.");
  return selectOrderEmailModel((data || []) as OrderEmailModel[], itemIds);
}

export function siteOrigin() {
  try {
    const url = new URL(process.env["PUBLIC_SITE_URL"] || "https://esteiratkbr.lovable.app");
    if (url.protocol === "https:" && !url.username && !url.password) return url.origin;
  } catch { /* Use the published store if the configured URL is invalid. */ }
  return "https://esteiratkbr.lovable.app";
}

export async function sendPaidOrderEmail(
  admin: AdminClient,
  orderId: string,
  send = sendTemplateEmail,
  options: { idempotencyKey?: string | undefined } = {},
) {
  const { data: order, error } = await admin.from("pix_orders")
    .select("id,status,payment_verified_at,tracking_access_hash,customer,email,amount,items,tracking_code")
    .eq("id", orderId).maybeSingle();
  if (error) throw new Error("Não foi possível consultar a confirmação.");
  if (!order || order.status !== "pago" || !order.payment_verified_at) return { sent: false, reason: "payment_not_verified" };
  const customer = order.customer && typeof order.customer === "object" && !Array.isArray(order.customer) ? order.customer : {};
  const recipient = order.email || (typeof customer["email"] === "string" ? customer["email"] : "");
  if (!recipient) return { sent: false, reason: "missing_email" };
  const items = (Array.isArray(order.items) ? order.items : []).filter((item): item is { id: string; title: string; quantity: number } =>
    item !== null && typeof item === "object" && !Array.isArray(item) && typeof item["id"] === "string" && typeof item["title"] === "string" && typeof item["quantity"] === "number");
  const model = await loadOrderEmailModel(admin, items.map(item => item.id));
  if (!model) return { sent: false, reason: "no_active_immediate_model" };
  const secret = process.env["LOVABLE_API_KEY"];
  if (!secret || !order.tracking_access_hash) throw new Error("O acesso privado do pedido não está disponível.");
  const token = await emailTrackingToken(order.id, order.tracking_access_hash, secret);
  const fields = {
    nome: typeof customer["nome"] === "string" ? customer["nome"] : "cliente",
    pedido: order.id.slice(0, 8).toUpperCase(),
    valor: Number(order.amount).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
    itens: items.map(item => `${item.title} x${item.quantity}`).join(", "),
    rastreio: order.tracking_code || "em preparação",
    link_rastreio: privateTrackingLink(siteOrigin(), order.id, token),
  };
  const log = await openEmailLog(admin, { orderId: order.id, templateId: model.id, recipient, isTest: false });
  return sendLogged(admin, log, () => send("panel-order-confirmation", recipient, {
    templateData: withEngagement(orderEmailProps(model, fields), log),
    idempotencyKey: options.idempotencyKey ?? `paid-order-confirmation-${order.id}`,
    senderName: null,
    ...(model.reply_to ? { replyTo: model.reply_to } : {}),
  }));
}

/** Only an in-flight send keeps the automatic key (safe retry of an ambiguous attempt).
 *  A failed run is final at the email API (409 run_failed on key reuse), so failures
 *  and already-accepted sends get a fresh key per admin event. */
export async function resendPaidOrderEmail(admin: AdminClient, orderId: string, eventId: string, send = sendTemplateEmail) {
  const { data: previous } = await admin.from("order_email_sends").select("status").eq("order_id", orderId).maybeSingle();
  const keepAutomaticKey = !previous || previous.status === "enviando";
  return sendPaidOrderEmail(admin, orderId, send, {
    idempotencyKey: keepAutomaticKey ? undefined : `paid-order-confirmation-resend-${orderId}-${eventId}`,
  });
}

export const privateTrackingLink = (origin: string, orderId: string, token: string) =>
  `${origin}/rastreio#pedido=${encodeURIComponent(orderId)}&acesso=${token}`;

/** Routes the button through the click counter (which redirects to the same link) and adds the open pixel. */
function withEngagement<T extends { trackingUrl: string }>(props: T, log: EmailLogEntry | null) {
  if (!log) return props;
  const origin = siteOrigin();
  return { ...props, trackingUrl: props.trackingUrl ? emailClickUrl(origin, log.token) : "", openPixelUrl: emailOpenPixelUrl(origin, log.token) };
}

/** Tests open public tracking directly; only real orders need the private-link redirect. */
function withTestEngagement<T extends { trackingUrl: string }>(props: T, log: EmailLogEntry | null) {
  if (!log) return props;
  return { ...props, openPixelUrl: emailOpenPixelUrl(siteOrigin(), log.token) };
}

async function sendLogged<R extends { sent: boolean }>(admin: AdminClient, log: EmailLogEntry | null, run: () => Promise<R>) {
  try {
    const result = await run();
    await finishEmailLog(admin, log, result);
    return result;
  } catch (error) {
    await finishEmailLog(admin, log, { error });
    throw error;
  }
}

export async function sendPanelEmailTest(admin: AdminClient, templateId: string, eventId: string, recipient: string, send = sendTemplateEmail) {
  const { data, error } = await admin.from("email_templates").select(modelColumns).eq("id", templateId).maybeSingle();
  if (error || !data || !data.enabled) throw new Error("Selecione um modelo ativo e salvo.");
  const model = data as OrderEmailModel;
  const log = await openEmailLog(admin, { orderId: null, templateId: model.id, recipient, isTest: true });
  return sendLogged(admin, log, () => send("panel-order-confirmation", recipient, {
    templateData: withTestEngagement(orderEmailProps(model, { nome: "Guilherme", pedido: "TESTE", valor: "R$ 0,00 (teste)", itens: "Produto de teste — nenhuma compra realizada", rastreio: "não emitido — teste de e-mail", link_rastreio: `${siteOrigin()}/rastreio` }, true), log),
    idempotencyKey: `panel-email-test-${eventId}`,
    senderName: null,
    ...(model.reply_to ? { replyTo: model.reply_to } : {}),
  }));
}