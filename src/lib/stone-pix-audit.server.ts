import {
  classifyStoneAudit,
  extractStoneLocationId,
  isStoneDivergence,
  STONE_DISCOVERY_URL,
  STONE_PIX_ORIGIN,
  stoneAmountToCents,
  type StoneAuditOutcome,
} from "./stone-pix-audit";

type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];

type StoneOrder = {
  id: string;
  provider: string;
  status: string;
  amount: number;
  charge_id: string | null;
  pix_qrcode: string;
};

type AuditRow = {
  order_id: string;
  provider: string;
  order_status: string;
  order_amount_cents: number;
  stone_status: string | null;
  stone_amount_cents: number | null;
  outcome: StoneAuditOutcome;
  error_category: string | null;
  checked_at: string;
};

export type StoneAuditBatchResult = {
  processed: number;
  matchedPaid: number;
  matchedUnpaid: number;
  divergent: number;
  failed: number;
  checkedAt: string | null;
};

export class StoneLookupError extends Error {
  constructor(readonly category: "transport" | "http" | "invalid_signature" | "invalid_response") {
    super("Não foi possível validar a resposta da Stone.");
  }
}

function bytesFromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*$/.test(normalized)) throw new StoneLookupError("invalid_response");
  try {
    const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
    const bytes = new Uint8Array(new ArrayBuffer(binary.length));
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch {
    throw new StoneLookupError("invalid_response");
  }
}

function base64UrlJson(value: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytesFromBase64Url(value)));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("object expected");
    return parsed as Record<string, unknown>;
  } catch {
    throw new StoneLookupError("invalid_response");
  }
}

async function responseText(response: Response, maximumBytes: number): Promise<string> {
  if (!response.ok) throw new StoneLookupError("http");
  const declaredLength = Number(response.headers.get("content-length") ?? 0);
  if (declaredLength > maximumBytes) throw new StoneLookupError("invalid_response");
  const text = await response.text();
  if (new TextEncoder().encode(text).byteLength > maximumBytes) throw new StoneLookupError("invalid_response");
  return text;
}

/** Cliente sem credenciais: valida o JWS RS256 com a chave pública oficial da Stone. */
export function createStoneClient(fetchImplementation: typeof fetch = fetch) {
  let keysPromise: Promise<Map<string, CryptoKey>> | null = null;

  const loadKeys = () => {
    keysPromise ??= (async () => {
      let response: Response;
      try {
        response = await fetchImplementation(STONE_DISCOVERY_URL, {
          redirect: "manual",
          signal: AbortSignal.timeout(10_000),
          headers: { Accept: "application/json" },
        });
      } catch {
        throw new StoneLookupError("transport");
      }
      const text = await responseText(response, 256_000);
      let body: unknown;
      try { body = JSON.parse(text); } catch { throw new StoneLookupError("invalid_response"); }
      const keys = (body as { keys?: unknown })?.keys;
      if (!Array.isArray(keys)) throw new StoneLookupError("invalid_response");
      const result = new Map<string, CryptoKey>();
      for (const candidate of keys) {
        if (!candidate || typeof candidate !== "object") continue;
        const jwk = candidate as JsonWebKey & { kid?: string };
        if (jwk.kty !== "RSA" || typeof jwk.kid !== "string" || !jwk.n || !jwk.e) continue;
        if (jwk.use && jwk.use !== "sig") continue;
        if (jwk.alg && jwk.alg !== "RS256") continue;
        const key = await crypto.subtle.importKey(
          "jwk",
          jwk,
          { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
          false,
          ["verify"],
        );
        result.set(jwk.kid, key);
      }
      if (!result.size) throw new StoneLookupError("invalid_response");
      return result;
    })();
    return keysPromise;
  };

  return {
    async lookup(locationId: string) {
      let response: Response;
      try {
        response = await fetchImplementation(`${STONE_PIX_ORIGIN}/pix/v2/${locationId}`, {
          redirect: "manual",
          signal: AbortSignal.timeout(12_000),
          headers: { Accept: "application/jose" },
        });
      } catch {
        throw new StoneLookupError("transport");
      }
      const compactJws = (await responseText(response, 128_000)).trim();
      const parts = compactJws.split(".");
      if (parts.length !== 3) throw new StoneLookupError("invalid_response");
      const [encodedHeader, encodedPayload, encodedSignature] = parts as [string, string, string];
      const header = base64UrlJson(encodedHeader);
      if (header["alg"] !== "RS256" || header["jku"] !== STONE_DISCOVERY_URL || typeof header["kid"] !== "string") {
        throw new StoneLookupError("invalid_signature");
      }
      const key = (await loadKeys()).get(header["kid"]);
      if (!key) throw new StoneLookupError("invalid_signature");
      const valid = await crypto.subtle.verify(
        "RSASSA-PKCS1-v1_5",
        key,
        bytesFromBase64Url(encodedSignature),
        new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`),
      );
      if (!valid) throw new StoneLookupError("invalid_signature");
      const payload = base64UrlJson(encodedPayload);
      const status = typeof payload["status"] === "string" ? payload["status"].trim().toUpperCase() : "";
      const value = payload["valor"];
      const original = value && typeof value === "object" && !Array.isArray(value)
        ? (value as Record<string, unknown>)["original"]
        : null;
      const amountCents = stoneAmountToCents(original);
      if (!status || amountCents === null) throw new StoneLookupError("invalid_response");
      return {
        status,
        amountCents,
        txid: typeof payload["txid"] === "string" ? payload["txid"] : null,
      };
    },
  };
}

export async function runStoneAuditBatch(client: AdminClient, requestedLimit = 12): Promise<StoneAuditBatchResult> {
  const limit = Math.max(1, Math.min(50, Math.trunc(requestedLimit)));
  const { data: orders, error } = await client.rpc("get_stone_pix_audit_batch", { _limit: limit });
  if (error) throw new Error("Não foi possível selecionar os Pix para conferência.");
  const candidates = (orders ?? []) as StoneOrder[];
  if (!candidates.length) return { processed: 0, matchedPaid: 0, matchedUnpaid: 0, divergent: 0, failed: 0, checkedAt: null };

  const stone = createStoneClient();
  const checkedAt = new Date().toISOString();
  const rows: AuditRow[] = [];
  for (let offset = 0; offset < candidates.length; offset += 6) {
    const chunk = candidates.slice(offset, offset + 6);
    rows.push(...await Promise.all(chunk.map(async (order): Promise<AuditRow> => {
      const base = {
        order_id: order.id,
        provider: order.provider,
        order_status: order.status,
        order_amount_cents: Math.round(Number(order.amount) * 100),
        checked_at: checkedAt,
      };
      const locationId = extractStoneLocationId(order.pix_qrcode);
      if (!locationId) return { ...base, stone_status: null, stone_amount_cents: null, outcome: "check_failed", error_category: "missing_location" };
      try {
        const charge = await stone.lookup(locationId);
        return {
          ...base,
          stone_status: charge.status,
          stone_amount_cents: charge.amountCents,
          outcome: classifyStoneAudit(order.status, base.order_amount_cents, charge.status, charge.amountCents),
          error_category: null,
        };
      } catch (caught) {
        return {
          ...base,
          stone_status: null,
          stone_amount_cents: null,
          outcome: "check_failed",
          error_category: caught instanceof StoneLookupError ? caught.category : "invalid_response",
        };
      }
    })));
  }

  const { error: saveError } = await client.from("stone_pix_audits").upsert(rows, { onConflict: "order_id" });
  if (saveError) throw new Error("Não foi possível guardar o resultado da conferência.");
  return {
    processed: rows.length,
    matchedPaid: rows.filter(row => row.outcome === "matched_paid").length,
    matchedUnpaid: rows.filter(row => row.outcome === "matched_unpaid").length,
    divergent: rows.filter(row => isStoneDivergence(row.outcome)).length,
    failed: rows.filter(row => row.outcome === "check_failed").length,
    checkedAt,
  };
}
