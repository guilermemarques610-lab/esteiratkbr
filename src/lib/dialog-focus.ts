import { useEffect } from "react";

let locks = 0;
let originalOverflow = "";

function lockScroll() {
  if (locks === 0) originalOverflow = document.body.style.overflow;
  locks += 1;
  document.body.style.overflow = "hidden";
  return () => {
    locks = Math.max(0, locks - 1);
    if (locks === 0) document.body.style.overflow = originalOverflow;
  };
}

/** Focus and scrolling belong to the topmost open dialog, including custom sheets. */
export function useDialogFocus(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const unlock = lockScroll();
    const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"]');
    const dialog = dialogs[dialogs.length - 1];
    const selector = 'button:not([disabled]), a[href], input, select, textarea, [tabindex="0"]';
    dialog?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
    const keydown = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !dialog) return;
      const elements = Array.from(dialog.querySelectorAll<HTMLElement>(selector)).filter((el) => el.getClientRects().length > 0);
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus({ preventScroll: true }); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus({ preventScroll: true }); }
    };
    document.addEventListener("keydown", keydown);
    return () => { unlock(); document.removeEventListener("keydown", keydown); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [open]);
}