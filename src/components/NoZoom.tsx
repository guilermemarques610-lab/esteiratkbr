import { useEffect } from "react";

/**
 * Trava apenas o gesto de pinça (iOS Safari).
 *
 * IMPORTANTE: não mexer no scroll da página. A versão anterior chamava
 * window.scrollTo(0, 0) quando a "visual viewport" mudava — e no celular ela
 * muda a cada rolagem (barra de endereço aparecendo/escondendo), o que jogava
 * o visitante de volta para o topo no meio da página.
 */
export function NoZoom() {
  useEffect(() => {
    const blockGesture = (e: Event) => e.preventDefault();
    document.addEventListener("gesturestart", blockGesture);
    document.addEventListener("gesturechange", blockGesture);
    document.addEventListener("gestureend", blockGesture);

    return () => {
      document.removeEventListener("gesturestart", blockGesture);
      document.removeEventListener("gesturechange", blockGesture);
      document.removeEventListener("gestureend", blockGesture);
    };
  }, []);

  return null;
}
