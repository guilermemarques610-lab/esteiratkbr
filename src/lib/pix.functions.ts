import { createServerFn } from "@tanstack/react-start";
import { validatePaymentItems, resolveShipping, paymentAmountMatches } from "./payment-validation";
import { paymentCustomerErrors } from "./payment-customer";
import { trackingAccessHashForOrder, trackingAccessMatches } from "./order-tracking";
import { nextRotationGateway, shouldRotatePixProvider } from "./pix-rotation";
import { existingPixResult, kirvusMayCheck, KIRVUS_CHECK_INTERVAL_MS, LOOKUP_INTERVAL_MS, publicSiteUrl } from "./payment-providers";
import { purchaseMetadata, consolidatedVantraItems } from "./vantra-model";
import { getCatalogItem, product as defaultProduct, type Product } from "@/data/products";
import { toImportedProduct } from "./imported-catalog";

/**
 * Cobrança Pix da loja.
 * Usa a plataforma selecionada no painel para gerar Pix real.
 * Sem plataforma ativa, retorna indisponibilidade sem criar pedido demonstrativo.
 *
 * Segurança: preços e frete NUNCA vêm do navegador — o servidor recalcula tudo
 * a partir do catálogo fixo ou dos produtos importados e rejeita itens desconhecidos.
 */

export type PixItemInput = { id: string; title: string; quantity: number; price: number };

export type CriarPixInput = {
  sessionId: string;
  amount: number;
  items: PixItemInput[];
  customer?: Record<string, string>;
  shippingFee?: number;
  shippingId?: string;
  paymentAttempt?: string;
  trackingToken?: string;
  parentOrder?: { id: string; trackingToken: string } | undefined;
  campaignParams?: Record<string, string>;
};

export type CriarPixResult = {
  orderId: string | null;
  qrcode: string | null;
  expiresAt: string | null;
  real: boolean;
  aviso: string | null;
  fieldErrors?: Partial<Record<"email" | "cpf", string>>;
  /** A plataforma recusou com certeza (nenhuma cobrança criada): o navegador pode tentar de novo com nova tentativa. */
  retryable?: boolean;
  transactionId?: string | null;
};


const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const round2 = (v: number) => Math.round(v * 100) / 100;

export const criarCobrancaPix = createServerFn({ method: "POST" })
  .inputValidator((input: CriarPixInput) => {
    if (!Array.isArray(input?.items) || input.items.length < 1 || input.items.length > 40) throw new Error("Carrinho inválido.");
    const shipping = resolveShipping(input.shippingId, input.shippingFee);
    const shippingFee = shipping.preco;

    return {
      sessionId: text(input.sessionId, 100) || "anon",
      paymentAttempt: text(input.paymentAttempt, 100),
      trackingToken: /^[a-f0-9]{64}$/.test(input.trackingToken ?? "") ? input.trackingToken : null,
      parentOrder: input.parentOrder,
      campaignParams: Object.fromEntries(Object.entries(input.campaignParams ?? {}).filter(([k,v]) => k.length <= 100 && typeof v === "string").map(([k,v]) => [k, v.slice(0,512)])),
      shippingFee,
      items: input.items.map((item) => ({ id: text(item?.id, 120), quantity: item?.quantity })),
      customer: Object.fromEntries(
        Object.entries(input?.customer ?? {}).map(([key, value]) => [
          text(key, 40),
          text(value, 200),
        ]),
      ) as Record<string, string>,
    };
  })
  .handler(async ({ data }): Promise<CriarPixResult> => {
    const fieldErrors = paymentCustomerErrors(data.customer);
    if (Object.keys(fieldErrors).length) return {
      orderId: null, qrcode: null, expiresAt: null, real: false,
      aviso: "Confira os dados indicados no endereço para gerar o Pix.", fieldErrors,
    };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const missingIds = [...new Set(data.items.map((item) => item.id).filter((id) => !getCatalogItem(id)).map((id) => id.replace(/-\d+$/, "")))];
    const importedProducts: Product[] = [];
    if (missingIds.length) {
      const { data: rows, error } = await supabaseAdmin.from("products").select("*").in("id", missingIds);
      if (error) throw new Error("Não foi possível validar os produtos do pedido.");
      importedProducts.push(...(rows ?? []).map((row) => toImportedProduct(row, defaultProduct)));
    }
    const items = validatePaymentItems(data.items, importedProducts);
    const amount = round2(items.reduce((acc, item) => acc + item.price * item.quantity, 0) + data.shippingFee);
    if (amount <= 0 || amount > 100000) throw new Error("Valor do pedido inválido.");
    const { getPaymentGateway, paymentFailureStatus, paymentFailureCategory } = await import("@/lib/payment-gateway.server");
    let gateway = await getPaymentGateway(supabaseAdmin);
    if (!gateway) {
      return {
        orderId: null,
        qrcode: null,
        expiresAt: null,
        real: false,
        aviso: "Pagamento Pix temporariamente indisponível.",
      };
    }

    try { gateway.validate({ amount: amount, shippingFee: data.shippingFee, items: items, customer: data.customer }); }
    catch (error) { return { orderId: null, qrcode: null, expiresAt: null, real: false, aviso: error instanceof Error ? error.message : "Confira os dados de pagamento." }; }
    // A database unique key is the concurrency boundary, not the button state.
    const attempt = data.paymentAttempt || crypto.randomUUID();
    const metadata = purchaseMetadata(items);
    let parentTransactionId: string | null = null;
    if (data.parentOrder && metadata.role !== "front") {
      const { data: parent } = await supabaseAdmin.from("pix_orders").select("charge_id,status,payment_verified_at,tracking_access_hash,purchase_role").eq("id", data.parentOrder.id).maybeSingle();
      if (parent?.status === "pago" && parent.payment_verified_at && parent.purchase_role === "front" && await trackingAccessMatches(data.parentOrder.trackingToken, parent.tracking_access_hash)) parentTransactionId = parent.charge_id;
    }
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([data.sessionId, attempt, items, data.shippingFee, data.customer])));
    const key = Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, "0")).join("");
    const { data: created, error } = await supabaseAdmin.from("pix_orders").insert({
      session_id: data.sessionId, amount: amount, items: items,
      customer: data.customer, provider: gateway.provider, email: data.customer['email'] || null,
      payment_attempt_key: key, payment_creation_state: "creating",
      vantra_enabled: true, purchase_role: metadata.role, offer_index: metadata.offerIndex ?? null,
      parent_transaction_id: parentTransactionId, campaign_params: data.campaignParams,
      vantra_items: consolidatedVantraItems(items, data.shippingFee),
      tracking_access_hash: await trackingAccessHashForOrder(data.trackingToken),
    }).select("id").single();
    if (error?.code === "23505") {
      const { data: existing } = await supabaseAdmin.from("pix_orders").select("id, provider, charge_id, pix_qrcode, pix_expires_at, payment_creation_state").eq("payment_attempt_key", key).maybeSingle();
      if (existing && !existing.pix_qrcode && existing.payment_creation_state === "rejected") {
        return { orderId: existing.id, qrcode: null, expiresAt: null, real: false, retryable: true,
          aviso: "A plataforma recusou a tentativa anterior. Toque em Fazer pedido para gerar um novo Pix." };
      }
      return { ...existingPixResult(existing, gateway.provider), transactionId: existing?.provider === gateway.provider ? existing.charge_id : null };
    }
    if (error || !created) throw new Error("Não foi possível registrar o pedido.");
    const id = created.id;

    const site = publicSiteUrl(process.env['PUBLIC_SITE_URL']);
    const tried = new Set<string>();
    const initialProvider = gateway.provider;
    // eslint-disable-next-line no-constant-condition
    while (true) {
    if (!gateway) throw new Error("Plataforma de pagamento indisponível.");
    tried.add(gateway.provider);
    try {
      const charge = await gateway.create({
        amount: amount,
        items: items,
        shippingFee: data.shippingFee,
        customer: {
          ...data.customer,
          nome: data.customer['nome'] ?? "",
          email: data.customer['email'] ?? "",
          telefone: data.customer['telefone'] ?? "",
          documento: data.customer['documento'] ?? data.customer['cpf'] ?? "",
          cep: data.customer['cep'] ?? "",
          endereco: data.customer['endereco'] ?? "",
          numero: data.customer['numero'] ?? "",
          complemento: data.customer['complemento'] ?? "",
          bairro: data.customer['bairro'] ?? "",
          cidade: data.customer['cidade'] ?? "",
          estado: data.customer['estado'] ?? "",
        },
        externalRef: id,
        postbackUrl:
          gateway.webhookUrl ??
          `${site}/api/public/webhooks/${gateway.provider}`,
      });

      const { error: saveError } = await supabaseAdmin
        .from("pix_orders")
        .update({
          charge_id: charge.chargeId,
          pix_qrcode: charge.qrcode,
          pix_expires_at: charge.expiresAt,
          provider_webhook_token: charge.webhookToken ?? null,
          payment_creation_state: "ready",
        })
        .eq("id", id);
      if (saveError) throw new Error("Não foi possível guardar a cobrança.");
      // Rodízio: após a 1ª falha, a plataforma que emitiu vira a ativa para as próximas vendas.
      if (gateway.provider !== initialProvider) {
        const { data: active } = await supabaseAdmin.from("payment_apis").select("provider").eq("enabled", true).maybeSingle();
        if (active?.provider === initialProvider) {
          const { error: promoteError } = await supabaseAdmin.rpc("select_payment_provider", { _provider: gateway.provider });
          console.warn("Pix active provider switched", { from: initialProvider, to: gateway.provider, ok: !promoteError });
        }
      }
      const [{ notifyPushcut }, { finishNoncriticalTask }] = await Promise.all([
        import("@/lib/pushcut.server"), import("@/lib/background-task.server"),
      ]);
      await finishNoncriticalTask((background) => notifyPushcut("gerado", { amount: amount }, background ? 3000 : 500));
      const { deliverVantra } = await import("./vantra-delivery.server");
      // Without a background lifetime the outbox retry delivers it; never hold the Pix screen for Vantra.
      await finishNoncriticalTask(async (background) => { if (background) await deliverVantra(supabaseAdmin, process.env['VANTRA_WEBHOOK_URL'], id); });

      return {
        orderId: id,
        transactionId: charge.chargeId,
        qrcode: charge.qrcode,
        expiresAt: charge.expiresAt,
        real: true,
        aviso: null,
      };
    } catch (error) {
      const status = paymentFailureStatus(error);
      const rejected = status !== null && status >= 400 && status < 500;
      const category = paymentFailureCategory(error);
      console.warn("Pix creation failed", { provider: gateway.provider, status, category });
      let confirmedNoCharge = false;
      if (gateway.provider === "paradise" && status === null && category === "transport") {
        try {
          const { getParadiseCredentials, paradiseReferenceHasNoCharge } = await import("./paradise.server");
          const credentials = await getParadiseCredentials(supabaseAdmin);
          confirmedNoCharge = credentials ? await paradiseReferenceHasNoCharge(credentials, id) : false;
          console.warn("Paradise reference checked after transport failure", { orderId: id, noCharge: confirmedNoCharge });
        } catch {
          console.warn("Paradise reference check failed; rotation blocked", { orderId: id });
        }
      }
      // Rodízio: só troca de plataforma quando a falha confirma que nenhuma cobrança foi criada.
      if (shouldRotatePixProvider(status, category, confirmedNoCharge)) {
        const next = await nextRotationGateway(tried, (p) => getPaymentGateway(supabaseAdmin, p), {
          amount: amount, shippingFee: data.shippingFee, items: items, customer: data.customer,
        });
        if (next) {
          const { error: switchError } = await supabaseAdmin.from("pix_orders")
            .update({ provider: next.provider, payment_creation_state: "creating" }).eq("id", id);
          if (!switchError) { console.warn("Pix provider rotation", { from: gateway.provider, to: next.provider }); gateway = next; continue; }
        }
      }
      await supabaseAdmin.from("pix_orders").update({ payment_creation_state: rejected ? "rejected" : "unknown" }).eq("id", id);
      const kName = gateway.provider === "korvex" ? "Korvex" : "Kirvus";
      const kFamily = gateway.provider === "kirvus" || gateway.provider === "korvex";
      const fieldErrors = kFamily && rejected
        ? category === "invalid_document" ? { cpf: `A ${kName} recusou o CPF/CNPJ. Confira o documento informado.` }
        : category === "invalid_email" ? { email: `A ${kName} recusou o e-mail. Confira o endereço informado.` }
        : undefined : undefined;
      const kirvusNotice = kFamily && rejected
        ? fieldErrors ? "Confira os dados indicados no endereço para gerar o Pix."
        : category === "invalid_phone" ? `A ${kName} recusou o telefone. Confira o número com DDD no endereço.`
        : category === "invalid_callback" ? `O endereço de confirmação da ${kName} precisa ser corrigido pela loja.`
        : category === "account_unavailable" ? `A conta da loja está indisponível na ${kName}. Entre em contato com a loja.`
        : null : null;
      const otherNotice = (gateway.provider === "freepay" || gateway.provider === "hidefy" || gateway.provider === "lulapay" || gateway.provider === "paradise" || gateway.provider === "pantherpay")
        ? category === "invalid_document" ? "A plataforma recusou o CPF/CNPJ. Confira o documento informado."
        : category === "invalid_email" ? "A plataforma recusou o e-mail. Confira o endereço informado."
        : category === "invalid_phone" ? "A plataforma recusou o telefone. Confira o número com DDD."
        : category === "rate_limited" ? "Muitos pedidos ao mesmo tempo. Aguarde alguns segundos e toque em Fazer pedido de novo."
        : category === "acquirer_unavailable" ? "O banco do Pix está instável agora. Tente de novo em instantes."
        : category === "amount_mismatch" ? "O valor do pedido não conferiu. Atualize a página e tente de novo."
        : null : null;
      return {
        orderId: id,
        qrcode: null,
        expiresAt: null,
        real: false,
        retryable: rejected,
        ...(fieldErrors ? { fieldErrors } : {}),
        aviso: kirvusNotice ?? otherNotice ?? (gateway.provider === "speedpag" && status === 424
          ? "A Speed Pag respondeu com erro 424 ao emitir o Pix. A falha ocorreu no serviço de pagamento; a loja não trocará de plataforma automaticamente."
          : rejected ? "A plataforma recusou a emissão do Pix. Nenhum código de pagamento foi gerado. Entre em contato com a loja." : "A plataforma não confirmou a emissão do Pix. Aguarde; uma nova cobrança não será criada para esta tentativa."),
      };
    }
    }
  });

export type StatusPixResult = { status: string; paid: boolean; trackingReady?: boolean };

/** Consulta o pagamento direto na SpeedPag e confirma o pedido quando pago. */
export const consultarPagamentoPix = createServerFn({ method: "POST" })
  .inputValidator((input: { orderId: string; trackingToken?: string }) => {
    const orderId = text(input?.orderId, 60);
    if (!orderId) throw new Error("Pedido inválido.");
    return { orderId, trackingToken: text(input.trackingToken, 64) };
  })
  .handler(async ({ data }): Promise<StatusPixResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order } = await supabaseAdmin
      .from("pix_orders")
      .select("id, status, charge_id, amount, provider, created_at, provider_checked_at, payment_verified_at, tracking_access_hash")
      .eq("id", data.orderId)
      .maybeSingle();
    if (!order) return { status: "desconhecido", paid: false };
    const accessAllowed = await trackingAccessMatches(data.trackingToken, order.tracking_access_hash);
    if (!accessAllowed) return { status: "desconhecido", paid: false };
    if (order.status === "pago") {
      if (order.payment_verified_at && accessAllowed) {
        const { sendPaidOrderEmail } = await import("./order-email.server");
        const { finishNoncriticalTask } = await import("./background-task.server");
        await finishNoncriticalTask(sendPaidOrderEmail(supabaseAdmin, order.id));
      }
      return { status: "pago", paid: true, trackingReady: Boolean(order.payment_verified_at) && accessAllowed };
    }
    if (!order.charge_id) return { status: order.status, paid: false };

    if (order.provider === "kirvus") {
      // Kirvus blocks polling; payment arrives by notification. Reconcile rarely and claim the slot atomically.
      if (!kirvusMayCheck(order.created_at, order.provider_checked_at)) return { status: order.status, paid: false };
      const stale = new Date(Date.now() - KIRVUS_CHECK_INTERVAL_MS).toISOString();
      const { data: claimed } = await supabaseAdmin.from("pix_orders")
        .update({ provider_checked_at: new Date().toISOString() })
        .eq("id", order.id).or(`provider_checked_at.is.null,provider_checked_at.lt.${stale}`)
        .select("id").maybeSingle();
      if (!claimed) return { status: order.status, paid: false };
    }
    if (order.provider === "freepay" || order.provider === "hidefy" || order.provider === "lulapay" || order.provider === "paradise" || order.provider === "korvex" || order.provider === "pantherpay") {
      // Shared per-key rate limits: one lookup per order every 15 s, claimed atomically.
      const stale = new Date(Date.now() - LOOKUP_INTERVAL_MS).toISOString();
      const { data: claimed } = await supabaseAdmin.from("pix_orders")
        .update({ provider_checked_at: new Date().toISOString() })
        .eq("id", order.id).or(`provider_checked_at.is.null,provider_checked_at.lt.${stale}`)
        .select("id").maybeSingle();
      if (!claimed) return { status: order.status, paid: false };
    }

    const { getPaymentGateway } = await import("@/lib/payment-gateway.server");
    const gateway = await getPaymentGateway(supabaseAdmin, order.provider);
    if (!gateway) return { status: order.status, paid: false };

    try {
      const charge = await gateway.find(String(order.charge_id));
      const { observePayment } = await import("./payment-observation.server");
      await observePayment(supabaseAdmin, order.id, order.provider ?? "unknown", "poll", charge.paid ? "paid_lookup" : charge.status);
      if (!charge.paid || !paymentAmountMatches(Number(order.amount), charge.amount)) return { status: charge.status, paid: false };
      const { confirmOrderPaid } = await import("@/lib/pix-confirm.server");
      await confirmOrderPaid(supabaseAdmin, String(order.id));
      return { status: "pago", paid: true, trackingReady: accessAllowed };
    } catch {
      return { status: order.status, paid: false };
    }
  });
