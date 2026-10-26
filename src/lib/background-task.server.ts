import { getRequest } from "@tanstack/react-start/server";

/** Published Nitro requests expose the host's lifetime extension on Request. */
export async function finishNoncriticalTask(task: Promise<unknown> | ((background: boolean) => Promise<unknown>)) {
  let waitUntil: ((promise: Promise<unknown>) => void) | undefined;
  try {
    const request = getRequest() as Request & { waitUntil?: (promise: Promise<unknown>) => void };
    if (typeof request.waitUntil === "function") waitUntil = request.waitUntil.bind(request);
  } catch { /* Tests and jobs may run without a request. */ }
  const pending = typeof task === "function" ? task(Boolean(waitUntil)) : task;
  const safeTask = pending.catch(() => { console.warn("Noncritical task unavailable"); });
  try {
    if (waitUntil) {
      waitUntil(safeTask);
      return;
    }
  } catch { /* Helpers can also run outside a request, such as local tests. */ }
  // Never abandon the promise on hosts without a background lifetime API.
  await safeTask;
}