import { getSessionId } from "./analytics";
declare global {
  interface Window { Vantra?: { track: (name: string) => void; linkOrder: (input: { transaction_id: string }) => void } }
}
let checkoutSent = new Set<string>();
let linked = new Set<string>();
export function waitForVantra(action: (api: NonNullable<Window["Vantra"]>) => void) {
  const started = Date.now();
  const attempt = () => {
    if (WindowIsPrivate()) return;
    if (window.Vantra) { try { action(window.Vantra); } catch { /* tracker never blocks checkout */ } return; }
    if (Date.now() - started < 10_000) window.setTimeout(attempt, 250);
  };
  attempt();
}
function WindowIsPrivate() { return /^\/(admin|auth|rastreio|confirmacao)/.test(window.location.pathname); }
export function initiateVantraCheckout(isOffer: boolean) {
  if (isOffer) return;
  const key = `vantra-checkout:${getSessionId()}`;
  waitForVantra(api => {
    try { if (sessionStorage.getItem(key)) return; } catch { /* memory fallback */ }
    if (checkoutSent.has(key)) return;
    api.track("InitiateCheckout"); checkoutSent.add(key);
    try { sessionStorage.setItem(key, "1"); } catch { /* memory fallback */ }
  });
}
export function linkVantraOrder(transactionId: string) {
  if (!transactionId) return;
  waitForVantra(api => {
    const key = `vantra-order:${transactionId}`;
    try { if (sessionStorage.getItem(key)) return; } catch { /* memory fallback */ }
    if (linked.has(transactionId)) return;
    api.linkOrder({ transaction_id: transactionId }); linked.add(transactionId);
    try { sessionStorage.setItem(key, "1"); } catch { /* memory fallback */ }
  });
}