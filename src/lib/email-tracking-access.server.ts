/** Separate deterministic email capability bound to the existing revocable hash. */
export async function emailTrackingToken(orderId: string, accessHash: string, secret: string) {
  if (!secret || !/^[a-f0-9]{64}$/.test(accessHash)) throw new Error("Acesso privado indisponível.");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`order-email-tracking-v1:${orderId}:${accessHash}`));
  return Array.from(new Uint8Array(signature), n => n.toString(16).padStart(2, "0")).join("");
}

export async function emailTrackingAccessMatches(token: string, orderId: string, hash: string | null, secret: string | undefined) {
  if (!secret || !hash || !/^[a-f0-9]{64}$/.test(token)) return false;
  const expected = await emailTrackingToken(orderId, hash, secret);
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ token.charCodeAt(i);
  return difference === 0;
}