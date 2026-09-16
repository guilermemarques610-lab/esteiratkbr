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
    await supabase.rpc("touch_presence", {
      _session_id: getSessionId(),
      _stage: stage,
      _path: window.location.pathname,
      _referrer: document.referrer || "",
    });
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

// Pedidos Pix são criados e confirmados exclusivamente no servidor
// (src/lib/pix.functions.ts e o webhook da Speed Pag). O navegador não
// pode mais registrar nem marcar pedidos como pagos.

