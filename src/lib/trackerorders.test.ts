import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { postTrackerOrder, trackerExternalId, trackerPayload, trackerPaymentAllowed, trackerResponse, type TrackerOrder } from "./trackerorders";
import { deliverTrackerOrders } from "./trackerorders.server";

const gateway = vi.hoisted(() => ({ find: vi.fn(), resolve: vi.fn() }));
vi.mock("./payment-gateway.server", () => ({ getPaymentGateway: gateway.resolve }));
const fixture = (): TrackerOrder => ({
  id: "synthetic-order", provider: "korvex", charge_id: "synthetic-charge", status: "pago",
  payment_verified_at: "2026-12-01T05:00:00Z", amount: 49.9, email: "buyer@example.test",
  customer: { nome: "Comprador Simulado", telefone: "(11) 99999-9999", cpf: "123.456.789-09", endereco: "Rua de Teste", numero: "123", complemento: "Apto 4", bairro: "Centro", cidade: "São Paulo", estado: "SP", cep: "01000-000" },
  items: [{ title: "Produto simulado", quantity: 1, price: 49.9 }],
});
beforeEach(() => {
  vi.stubEnv("TRACKER_WEBHOOK_KEY", "test-wh");
  vi.stubEnv("TRACKER_ANON_KEY", "test-only-anon");
  gateway.find.mockReset().mockResolvedValue({ paid: true, amount: 49.9 });
  gateway.resolve.mockReset().mockResolvedValue({ provider: "korvex", find: gateway.find });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("TrackerOrders contrato", () => {
  it("envia à API create-order com Bearer e webhook_key do projeto, sem chave na URL", async () => {
    const request = vi.fn<typeof fetch>().mockImplementation(async (input, options) => {
      const endpoint = new URL(String(input));
      expect(endpoint.origin).toBe("https://api.trackerorders.online");
      expect(endpoint.pathname).toBe("/functions/v1/create-order");
      expect(endpoint.search).toBe("");
      expect(new Headers(options?.headers).get("Authorization")).toBe("Bearer test-only");
      expect(JSON.parse(String(options?.body))).toEqual({ ...trackerPayload(fixture()), webhook_key: "test-wh" });
      expect(options?.method).toBe("POST");
      expect(options?.redirect).toBe("manual");
      return Response.json({ tracking_code: "TESTCODE" });
    });
    expect((await postTrackerOrder(fixture(), { anonKey: "test-only", webhookKey: "test-wh" }, request)).state).toBe("delivered");
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("envia nome, e-mail, telefone brasileiro, total e itens reais em string JSON", () => {
    const payload = trackerPayload(fixture());
    expect(payload.customer_name).toBe("Comprador Simulado");
    expect(payload.customer_email).toBe("buyer@example.test");
    expect(payload.customer_phone).toBe("+5511999999999");
    expect(payload.total_value).toBe(49.9);
    expect(JSON.parse(payload.order_items)).toEqual([{ name: "Produto simulado", qty: 1, price: 49.9 }]);
  });
  it("aceita cliente sem telefone, CPF ou endereço conforme campos opcionais da API", () => {
    const order = fixture(); order.customer = { nome: "Comprador Simulado" };
    expect(trackerPayload(order).customer_phone).toBeUndefined();
    expect(trackerPayload(order).customer_email).toBe("buyer@example.test");
  });
  it("não duplica +55 em telefone que já tem país", () => {
    const order = fixture(); order.customer = { ...(order.customer as object), telefone: "+55 (11) 99999-9999" };
    expect(trackerPayload(order).customer_phone).toBe("+5511999999999");
  });
  it.each(["gerado", "pendente", "expirado", "recusado"])("%s não autoriza envio mesmo com resposta do navegador", status => {
    expect(trackerPaymentAllowed({ ...fixture(), status }, { paid: true, amount: 49.9 })).toBe(false);
  });
  it("exige pagamento verificado e valor exatamente igual", () => {
    expect(trackerPaymentAllowed(fixture(), { paid: true, amount: 49.9 })).toBe(true);
    expect(trackerPaymentAllowed(fixture(), { paid: false, amount: 49.9 })).toBe(false);
    expect(trackerPaymentAllowed(fixture(), { paid: true, amount: 49.89 })).toBe(false);
    expect(trackerPaymentAllowed({ ...fixture(), payment_verified_at: null }, { paid: true, amount: 49.9 })).toBe(false);
  });
  it("sucesso e duplicata guardam o mesmo código", () => {
    expect(trackerResponse(200, { tracking_code: "TESTCODE" })).toEqual({ state: "delivered", trackingCode: "TESTCODE", error: null });
    expect(trackerResponse(200, { success: true, tracking_code: "TESTCODE" })).toEqual({ state: "delivered", trackingCode: "TESTCODE", error: null });
    expect(trackerResponse(200, { duplicate: true, tracking_code: "TESTCODE" }).state).toBe("delivered");
  });
  it("falta de TK nunca é marcada como entregue mesmo com success ou duplicate", () => {
    expect(trackerResponse(200, { success: true, duplicate: true, pending_credits: true, tracking_code: "TESTCODE" }).state).toBe("pending_credits");
  });
  it.each([429, 500, 503])("HTTP %i continua pendente para nova tentativa", status => {
    expect(trackerResponse(status, { success: true, tracking_code: "TESTCODE" }).state).toBe("retry");
  });
  it("resposta inválida, redirect ou recusa não equivalem a enviado", () => {
    expect(trackerResponse(200, { success: true }).state).toBe("retry");
    expect(trackerResponse(200, { success: false, tracking_code: "TESTCODE" }).state).toBe("retry");
    expect(trackerResponse(302, {}).state).toBe("failed");
    expect(trackerResponse(401, {}).state).toBe("failed");
  });
  it("erro de rede repete exatamente o ID da transação e não segue redirects", async () => {
    const ids: string[] = [];
    const request = vi.fn<typeof fetch>().mockImplementation(async (_url, options) => {
      expect(options?.redirect).toBe("manual");
      expect(new Headers(options?.headers).has("Authorization")).toBe(true);
      const body = JSON.parse(String(options?.body)) as Record<string, unknown>;
      ids.push(String(body["external_order_id"]));
      if (ids.length === 1) throw new Error("simulated_network_failure");
      return Response.json({ duplicate: true, tracking_code: "TESTCODE" });
    });
    expect((await postTrackerOrder(fixture(), { anonKey: "test-only", webhookKey: "test-wh" }, request)).state).toBe("retry");
    expect((await postTrackerOrder(fixture(), { anonKey: "test-only", webhookKey: "test-wh" }, request)).state).toBe("delivered");
    expect(ids).toEqual(["pix-korvex-synthetic-charge", "pix-korvex-synthetic-charge"]);
  });
});

/** Entire server delivery path uses an in-memory database and intercepted provider/Tracker calls. */
function fakeDatabase(order = fixture()) {
  let claimed = false;
  let attempts = 0;
  const saved: Record<string, unknown>[] = [];
  const client = {
    rpc: async () => {
      if (claimed) return { data: [], error: null };
      claimed = true; attempts++;
      return { data: [{ order_id: order.id, external_order_id: trackerExternalId(order), attempts }], error: null };
    },
    from: (table: string) => {
      const chain = {
        select: () => chain, eq: () => chain,
        single: async () => ({ data: { ...order, tracking_email_provider: "trackerorders" }, error: null }),
        update: (values: Record<string, unknown>) => { expect(table).toBe("tracker_order_deliveries"); saved.push(values); return chain; },
        then: (resolve: (v: { error: null }) => void) => resolve({ error: null }),
      };
      return chain;
    },
  } as unknown as Parameters<typeof deliverTrackerOrders>[0];
  return { client, saved, unlock: () => { claimed = false; } };
}
describe("Fluxo completo simulado de entrega", () => {
  it("webhook e consulta concorrentes fazem apenas um POST após lookup do provedor", async () => {
    const db = fakeDatabase();
    const post = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ tracking_code: "TESTCODE" }));
    vi.stubGlobal("fetch", post);
    await Promise.all([deliverTrackerOrders(db.client, "synthetic-order"), deliverTrackerOrders(db.client, "synthetic-order")]);
    expect(gateway.resolve).toHaveBeenCalledWith(db.client, "korvex");
    expect(gateway.find).toHaveBeenCalledWith("synthetic-charge");
    expect(post).toHaveBeenCalledTimes(1);
    expect(db.saved[0]?.["state"]).toBe("delivered");
    expect(db.saved[0]?.["tracking_code"]).toBe("TESTCODE");
    expect(typeof db.saved[0]?.["delivered_at"]).toBe("string");
  });
  it.each([{ paid: false, amount: 49.9 }, { paid: true, amount: 49.89 }])("não envia quando a consulta autenticada não confirma o pagamento/valor", async charge => {
    const db = fakeDatabase(); gateway.find.mockResolvedValue(charge);
    const post = vi.fn(); vi.stubGlobal("fetch", post);
    await deliverTrackerOrders(db.client);
    expect(post).not.toHaveBeenCalled();
    expect(db.saved[0]?.["state"]).toBe("failed");
  });
  it("não consulta nem envia pedido sem proveniência de pagamento", async () => {
    const db = fakeDatabase({ ...fixture(), payment_verified_at: null });
    const post = vi.fn(); vi.stubGlobal("fetch", post);
    await deliverTrackerOrders(db.client);
    expect(gateway.find).not.toHaveBeenCalled(); expect(post).not.toHaveBeenCalled();
  });
  it("não usa uma gateway diferente da registrada no pedido", async () => {
    const db = fakeDatabase(); gateway.resolve.mockResolvedValue({ provider: "hidefy", find: gateway.find });
    const post = vi.fn(); vi.stubGlobal("fetch", post);
    await deliverTrackerOrders(db.client);
    expect(gateway.find).not.toHaveBeenCalled(); expect(post).not.toHaveBeenCalled();
    expect(db.saved[0]?.["state"]).toBe("retry");
  });
  it("503 e resposta duplicada usam o mesmo ID e só a segunda marca enviado", async () => {
    const db = fakeDatabase(); const ids: unknown[] = [];
    const post = vi.fn<typeof fetch>().mockImplementation(async (_url, options) => {
      ids.push((JSON.parse(String(options?.body)) as Record<string, unknown>)["external_order_id"]);
      return ids.length === 1 ? new Response("unavailable", { status: 503 }) : Response.json({ duplicate: true, tracking_code: "TESTCODE" });
    });
    vi.stubGlobal("fetch", post);
    await deliverTrackerOrders(db.client); db.unlock(); await deliverTrackerOrders(db.client);
    expect(ids).toEqual(["pix-korvex-synthetic-charge", "pix-korvex-synthetic-charge"]);
    expect(db.saved[0]?.["state"]).toBe("retry"); expect(db.saved[0]?.["delivered_at"]).toBeUndefined();
    expect(db.saved[1]?.["state"]).toBe("delivered"); expect(db.saved[1]?.["tracking_code"]).toBe("TESTCODE");
  });
});