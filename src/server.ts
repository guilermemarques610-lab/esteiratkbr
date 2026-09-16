import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

/**
 * A loja precisa abrir dentro de cloakers, encurtadores, redirects e painéis de
 * link (que muitas vezes carregam a página em um iframe ou proxy). Removemos
 * qualquer bloqueio de incorporação e liberamos frame-ancestors para que o link
 * nunca apareça como "página suspensa"/bloqueada.
 */
function allowEmbedding(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.delete("x-frame-options");
  headers.delete("cross-origin-opener-policy");
  headers.delete("cross-origin-embedder-policy");
  headers.delete("cross-origin-resource-policy");

  const csp = headers.get("content-security-policy");
  if (csp) {
    const cleaned = csp
      .split(";")
      .map((part) => part.trim())
      .filter((part) => part && !/^frame-ancestors/i.test(part));
    cleaned.push("frame-ancestors *");
    headers.set("content-security-policy", cleaned.join("; "));
  } else {
    headers.set("content-security-policy", "frame-ancestors *");
  }

  headers.set("referrer-policy", "no-referrer-when-downgrade");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return allowEmbedding(await normalizeCatastrophicSsrResponse(response));
    } catch (error) {
      console.error(error);
      return allowEmbedding(
        new Response(renderErrorPage(), {
          status: 500,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
      );
    }
  },
};
