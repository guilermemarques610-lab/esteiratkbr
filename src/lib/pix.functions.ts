import { createServerFn } from "@tanstack/react-start";
import { orderBumps, product, shippingOptions } from "@/data/products";

/**
 * Cobrança Pix da loja.
 * Se houver uma API da SpeedPag ativa no painel, o Pix é real (copia e cola do banco).
 * Sem API cadastrada, o pedido é registrado normalmente em modo demonstrativo.
 *
 * Segurança: preços e frete NUNCA vêm do navegador — o servidor recalcula tudo
 * a partir do catálogo (src/data/products.ts) e rejeita itens desconhecidos.
 */

export type PixItemInput = { id: string; title: string; quantity: number; price: number };

export type CriarPixInput = {
  sessionId: string;
  amount: number;
  items: PixItemInput[];
  customer?: Record<string, string>;
  shippingFee?: number;
};

export type CriarPixResult = {
  orderId: string | null;
  qrcode: string | null;
  expiresAt: string | null;
  real: boolean;
  aviso: string | null;
};

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const round2 = (v: number) => Math.round(v * 100) / 100;

/** Preço oficial de um item pelo identificador; null se não existe no catálogo. */
const catalogPrice = (id: string): number | null => {
  if (id === product.id || id.startsWith(`${product.id}-`)) return product.price;
  const bump = orderBumps.find((b) => b.id === id);
  if (bump) return bump.price;
  return null;
};

const ALLOWED_SHIPPING_FEES = shippingOptions.map((o) => o.preco);

export const criarCobrancaPix = createServerFn({ method: "POST" })
  .inputValidator((input: CriarPixInput) => {
    const items = Array.isArray(input?.items) ? input.items.slice(0, 40) : [];
    if (items.length === 0) throw new Error("Carrinho vazio.");

    // Recalcula cada item pelo catálogo — o preço enviado pelo cliente é ignorado.
    const validatedItems = items.map((item) => {
      const id = text(item?.id, 160);
      const price = catalogPrice(id);
      if (price === null) throw new Error("Produto não encontrado no catálogo.");
      return {
        id,
        title: text(item?.title, 120) || product.title,
        quantity: Math.max(1, Math.min(99, Math.round(Number(item?.quantity) || 1))),
        price,
      };
    });

    // Frete só é aceito se for exatamente uma das opções oficiais.
    const shippingFee = round2(Number(input?.shippingFee ?? 0) || 0);
    if (!ALLOWED_SHIPPING_FEES.some((fee) => Math.abs(fee - shippingFee) < 0.001)) {
      throw new Error("Opção de frete inválida.");
    }

    const amount = round2(
      validatedItems.reduce((acc, item) => acc + item.price * item.quantity, 0) + shippingFee,
    );
    if (amount <= 0 || amount > 100000) throw new Error("Valor do pedido inválido.");

    return {
      sessionId: text(input.sessionId, 100) || "anon",
      amount,
      shippingFee,
      items: validatedItems,
      customer: Object.fromEntries(
        Object.entries(input?.customer ?? {}).map(([key, value]) => [
          text(key, 40),
          text(value, 200),
        ]),
      ) as Record<string, string>,
    };
  })
  .handler(async ({ data }): Promise<CriarPixResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: orderId, error } = await supabaseAdmin.rpc("create_pix_order", {
      _session_id: data.sessionId,
      _amount: data.amount,
      _items: data.items,
      _customer: data.customer,
      _provider: "speedpag",
    });
    if (error) throw error;
    const id = orderId ? String(orderId) : null;

    const { notifyPushcut } = await import("@/lib/pushcut.server");
    await notifyPushcut("gerado", {
      amount: data.amount,
      items: data.items,
      customer: data.customer,
    });

    if (data.customer['email']) {
      await supabaseAdmin.from("pix_orders").update({ email: data.customer['email'] }).eq("id", id as string);
    }

    const { getSpeedpagCredentials, createPixCharge } = await import("@/lib/speedpag.server");
    const creds = await getSpeedpagCredentials(supabaseAdmin);
    if (!creds || !id) {
      return {
        orderId: id,
        qrcode: null,
        expiresAt: null,
        real: false,
        aviso: creds ? null : "Pix em modo demonstrativo (nenhuma API de pagamento ativa).",
      };
    }

    const site = process.env['PUBLIC_SITE_URL'] ?? "";
    try {
      const charge = await createPixCharge(creds, {
        amount: data.amount,
        items: data.items,
        shippingFee: data.shippingFee,
        customer: {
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
          creds.webhookUrl ??
          (site ? `${site.replace(/\/+$/, "")}/api/public/webhooks/speedpag` : null),
      });

      await supabaseAdmin
        .from("pix_orders")
        .update({
          charge_id: charge.chargeId,
          pix_qrcode: charge.qrcode,
          pix_expires_at: charge.expiresAt,
        })
        .eq("id", id);

      return {
        orderId: id,
        qrcode: charge.qrcode,
        expiresAt: charge.expiresAt,
        real: true,
        aviso: null,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : "falha na cobrança";
      return {
        orderId: id,
        qrcode: null,
        expiresAt: null,
        real: false,
        aviso: `Não foi possível gerar o Pix agora (${detail}).`,
      };
    }
  });

export type StatusPixResult = { status: string; paid: boolean };

/** Consulta o pagamento direto na SpeedPag e confirma o pedido quando pago. */
export const consultarPagamentoPix = createServerFn({ method: "POST" })
  .inputValidator((input: { orderId: string }) => {
    const orderId = text(input?.orderId, 60);
    if (!orderId) throw new Error("Pedido inválido.");
    return { orderId };
  })
  .handler(async ({ data }): Promise<StatusPixResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order } = await supabaseAdmin
      .from("pix_orders")
      .select("id, status, charge_id")
      .eq("id", data.orderId)
      .maybeSingle();
    if (!order) return { status: "desconhecido", paid: false };
    if (order.status === "pago") return { status: "pago", paid: true };
    if (!order.charge_id) return { status: order.status, paid: false };

    const { getSpeedpagCredentials, findPixCharge } = await import("@/lib/speedpag.server");
    const creds = await getSpeedpagCredentials(supabaseAdmin);
    if (!creds) return { status: order.status, paid: false };

    try {
      const charge = await findPixCharge(creds, String(order.charge_id));
      if (!charge.paid) return { status: charge.status, paid: false };
      const { confirmOrderPaid } = await import("@/lib/pix-confirm.server");
      await confirmOrderPaid(supabaseAdmin, String(order.id));
      return { status: "pago", paid: true };
    } catch {
      return { status: order.status, paid: false };
    }
  });
