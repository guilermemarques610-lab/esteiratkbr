import { createServerFn } from "@tanstack/react-start";

const ALLOWED_EVENTS = new Set([
  "ViewContent",
  "ClickButton",
  "AddToCart",
  "InitiateCheckout",
  "AddPaymentInfo",
  "PlaceAnOrder",
  "CompletePayment",
  "SelectColor",
]);

type StoreEventInput = {
  sessionId: string;
  name: string;
  path: string;
  value?: number;
};

/** Registra ações públicas sem liberar a tabela nem funções privilegiadas ao navegador. */
export const recordStoreEvent = createServerFn({ method: "POST" })
  .inputValidator((input: StoreEventInput) => {
    const sessionId = String(input?.sessionId ?? "").slice(0, 100);
    const name = String(input?.name ?? "").slice(0, 60);
    const path = String(input?.path ?? "").slice(0, 300);
    // Etapas detalhadas do checkout: "Etapa:endereco_salvo", "Campo:cep", "ErroCampo:cpf"...
    const isStep = /^(Etapa|Campo|ErroCampo):[a-z0-9_-]{2,40}$/i.test(name);
    if (!sessionId || (!ALLOWED_EVENTS.has(name) && !isStep)) throw new Error("Evento inválido.");
    const numericValue = Number(input?.value);
    return {
      sessionId,
      name,
      path,
      ...(Number.isFinite(numericValue) ? { value: numericValue } : {}),
    };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("analytics_events").insert({
      session_id: data.sessionId,
      name: data.name,
      path: data.path,
      ...(data.value !== undefined ? { value: data.value } : {}),
    });
    if (error) throw error;
    return { ok: true };
  });