import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";

const FUNNEL_PATHS = new Set(["/", "/verificacao01", "/verificacao02", "/verificacao03", "/loja", "/verificar", "/produto", "/carrinho", "/checkout", "/checkout01", "/checkout02", "/upsell", "/upsell2", "/downsell", "/obrigado"]);
export function FunnelTracker() {
  const pathname = useRouterState({ select: state => state.location.pathname });
  const enabled = FUNNEL_PATHS.has(pathname);
  useEffect(() => {
    if (!enabled || document.getElementById("vantra-funnel-tracker")) return;
    const script = document.createElement("script");
    script.id = "vantra-funnel-tracker";
    script.async = true;
    script.src = "https://vantratrack.com/tracker.js";
    script.dataset["project"] = "vp_40fb8622c7c84598bb931dbd4f31cc246d0788ee";
    document.head.appendChild(script);
    // Removing the tag cannot undo third-party listeners. Private tracking uses full-page navigation.
    return () => { script.remove(); };
  }, [enabled]);
  return null;
}