import { getRequest } from "@tanstack/react-start/server";

/** Published Nitro requests expose the host's lifetime extension on Request. */
export async function finishNoncriticalTask(task: Promise<unknown>) {
  const safeTask = task.catch(() => { console.warn("Noncritical task unavailable"); });
  try {
    const request = getRequest() as Request & { waitUntil?: (promise: Promise<unknown>) => void };
    if (typeof request.waitUntil === "function") {
      request.waitUntil(safeTask);
      return;
    }
  } catch { /* Helpers can also run outside a request, such as local tests. */ }
  // Never abandon the promise on hosts without a background lifetime API.
  await safeTask;
}