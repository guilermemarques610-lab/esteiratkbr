/** Avisos no celular via Pushcut (Pix gerado / venda paga). Nunca quebra o fluxo. */

const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type Info = { amount: number; items?: unknown; customer?: Record<string, unknown> | null };

function resumo(info: Info) {
  const nome = String(info.customer?.["nome"] ?? "").trim() || "Cliente";
  const itens = Array.isArray(info.items)
    ? info.items
        .map((i: any) => `${Number(i?.quantity) || 1}x ${String(i?.title ?? "")}`)
        .join(", ")
    : "";
  return { nome, itens };
}

export async function notifyPushcut(kind: "gerado" | "pago", info: Info) {
  const url =
    kind === "pago" ? process.env["PUSHCUT_PAID_URL"] : process.env["PUSHCUT_GENERATED_URL"];
  if (!url) return;
  const { nome, itens } = resumo(info);
  const title =
    kind === "pago"
      ? `💰 Venda paga: ${brl(info.amount)}`
      : `🕒 Pix gerado: ${brl(info.amount)}`;
  const text = `${nome}${itens ? ` • ${itens}` : ""}`;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, text }),
    });
  } catch (err) {
    console.error("[pushcut]", err);
  }
}
