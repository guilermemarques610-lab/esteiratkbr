/**
 * Envio dos eventos de compra pelo servidor (TikTok Events API 2.0).
 * Roda somente no servidor: usa o token de acesso guardado nas configurações.
 */
import { createHash } from "node:crypto";

const ENDPOINT = "https://business-api.tiktok.com/open_api/v1.3/event/track/";

const hash = (value: string) =>
  createHash("sha256").update(value.trim().toLowerCase()).digest("hex");

export type OrderForEvent = {
  id: string;
  amount: number;
  items: unknown;
  customer: Record<string, unknown> | null;
  email: string | null;
};

type Settings = {
  tiktok_pixel_id: string | null;
  tiktok_access_token: string | null;
  tiktok_events_api_enabled: boolean;
  tiktok_test_event_code: string | null;
};

export async function sendPurchaseEvent(
  order: OrderForEvent,
  settings: Settings,
): Promise<{ sent: boolean; detail: string }> {
  if (process.env['VANTRA_WEBHOOK_URL']) return { sent: false, detail: "Compras enviadas exclusivamente pela Vantra." };
  const envToken = process.env['TIKTOK_ACCESS_TOKEN']?.trim();
  if (!settings.tiktok_access_token && envToken) {
    settings = { ...settings, tiktok_access_token: envToken, tiktok_events_api_enabled: true };
  }
  if (!settings.tiktok_events_api_enabled) {
    return { sent: false, detail: "Envio pelo servidor desativado nas configurações." };
  }
  if (!settings.tiktok_pixel_id || !settings.tiktok_access_token) {
    return { sent: false, detail: "Falta o ID do pixel ou o token da API de eventos." };
  }

  const customer = order.customer ?? {};
  const email = order.email ?? (customer["email"] as string | undefined) ?? "";
  const phoneDigits = String(customer["telefone"] ?? "").replace(/\D/g, "");
  const phone = phoneDigits ? `+55${phoneDigits.replace(/^55/, "")}` : "";

  const list = Array.isArray(order.items) ? (order.items as Record<string, unknown>[]) : [];
  const contents = list.map((item) => ({
    content_id: String(item["id"] ?? item["title"] ?? "item"),
    content_name: String(item["title"] ?? "item"),
    quantity: Number(item["quantity"] ?? 1),
    price: Number(item["price"] ?? 0),
  }));

  const body = {
    event_source: "web",
    event_source_id: settings.tiktok_pixel_id,
    ...(settings.tiktok_test_event_code ? { test_event_code: settings.tiktok_test_event_code } : {}),
    data: [
      {
        event: "CompletePayment",
        event_time: Math.floor(Date.now() / 1000),
        event_id: `order-${order.id}`,
        user: {
          ...(email ? { email: hash(email) } : {}),
          ...(phone ? { phone: hash(phone) } : {}),
          ...(customer["ttclid"] ? { ttclid: String(customer["ttclid"]) } : {}),
          ...(customer["ttp"] ? { ttp: String(customer["ttp"]) } : {}),
        },
        properties: {
          currency: "BRL",
          value: Number(order.amount),
          content_type: "product",
          contents,
        },
        page: {
          url: String(customer["landing_url"] ?? "https://esteiratkbr.lovable.app/"),
        },
      },
    ],
  };

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Access-Token": settings.tiktok_access_token,
    },
    body: JSON.stringify(body),
  });

  const text = await response.text();
  if (!response.ok) {
    console.error(`TikTok Events API falhou [${response.status}]: ${text}`);
    return { sent: false, detail: `TikTok respondeu ${response.status}: ${text}` };
  }
  const parsed = JSON.parse(text) as { code?: number; message?: string };
  if (parsed.code !== 0) {
    console.error(`TikTok Events API recusou o evento: ${text}`);
    return { sent: false, detail: parsed.message ?? text };
  }
  return { sent: true, detail: "Evento CompletePayment enviado ao TikTok." };
}
