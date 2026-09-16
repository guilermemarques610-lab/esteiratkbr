import { useEffect } from "react";

/**
 * Trava de zoom: impede gesto de pinça (iOS Safari) e mantém a janela
 * visual sempre sem deslocamento/zoom residual depois de digitar em campos.
 */
export function NoZoom() {
  useEffect(() => {
    const blockGesture = (e: Event) => e.preventDefault();
    document.addEventListener("gesturestart", blockGesture);
    document.addEventListener("gesturechange", blockGesture);
    document.addEventListener("gestureend", blockGesture);

    const vv = window.visualViewport;
    const resetView = () => {
      if (vv && (vv.scale !== 1 || vv.offsetLeft !== 0 || vv.offsetTop !== 0)) {
        window.scrollTo(0, 0);
      }
    };
    vv?.addEventListener("scroll", resetView);
    vv?.addEventListener("resize", resetView);
    window.addEventListener("focusout", resetView);

    return () => {
      document.removeEventListener("gesturestart", blockGesture);
      document.removeEventListener("gesturechange", blockGesture);
      document.removeEventListener("gestureend", blockGesture);
      vv?.removeEventListener("scroll", resetView);
      vv?.removeEventListener("resize", resetView);
      window.removeEventListener("focusout", resetView);
    };
  }, []);

  return null;
}
