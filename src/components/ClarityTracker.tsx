import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { clarityTag, startClarity } from "@/lib/clarity";

/**
 * Liga o Microsoft Clarity e marca cada troca de página,
 * para você ver no painel do Clarity onde os visitantes passam e onde travam.
 */
export function ClarityTracker() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    startClarity();
  }, []);

  useEffect(() => {
    clarityTag("pagina", pathname);
  }, [pathname]);

  return null;
}
