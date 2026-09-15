import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Stage = "produto" | "carrinho" | "checkout" | "pagamento";

const SESSION_KEY = "visitorSessionId";

export function getSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  let id = window.localStorage.getItem(SESSION_KEY);
  if (!id) {
    id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `s-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

async function ping(stage: Stage) {
  try {
    await supabase.from("presence").upsert(
      {
        session_id: getSessionId(),
        stage,
        path: window.location.pathname,
        referrer: document.referrer || null,
        last_seen: new Date().toISOString(),
      },
      { onConflict: "session_id" },
    );
  } catch {
    /* analytics never breaks the store */
  }
}

/** Mantém o visitante marcado como "online" na etapa informada. */
export function usePresence(stage: Stage) {
  useEffect(() => {
    void ping(stage);
    const timer = window.setInterval(() => void ping(stage), 20_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void ping(stage);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [stage]);
}

export type PixItem = { title: string; quantity: number; price: number };

export async function registrarPixGerado(input: {
  amount: number;
  items: PixItem[];
  customer?: Record<string, unknown>;
  provider?: string | null;
}): Promise<string | null> {
  try {
    const { data } = await supabase
      .from("pix_orders")
      .insert({
        session_id: getSessionId(),
        status: "gerado",
        amount: input.amount,
        items: input.items,
        customer: input.customer ?? {},
        provider: input.provider ?? null,
      })
      .select("id")
      .maybeSingle();
    return data?.id ?? null;
  } catch {
    return null;
  }
}

export async function marcarPixPago(orderId: string) {
  try {
    await supabase
      .from("pix_orders")
      .update({ status: "pago", paid_at: new Date().toISOString() })
      .eq("id", orderId);
  } catch {
    /* ignore */
  }
}
