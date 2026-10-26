/** Avisos no celular via Pushcut (Pix gerado / venda paga). Nunca quebra o fluxo. */

export async function notifyPushcut(kind: "gerado" | "pago", info: { amount: number }, timeoutMs = 3000) {
  const url =
    kind === "pago" ? process.env["PUSHCUT_PAID_URL"] : process.env["PUSHCUT_GENERATED_URL"];
  if (!url) return;
  const brl = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const title = kind === "pago" ? "💰 Venda paga" : "🕒 Pix gerado";
  const text = brl(info.amount);
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, text }),
    });
    if (!response.ok) console.warn("[pushcut] notification rejected", { status: response.status });
  } catch {
    console.error("[pushcut] notification unavailable");
  }
}
