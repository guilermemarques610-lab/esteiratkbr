/** Descobre cidade/UF oficiais pelo CEP (ViaCEP, com BrasilAPI de reserva). Nunca lança: devolve null. */
export async function lookupCityByCep(cep: unknown): Promise<{ city: string; region: string } | null> {
  const digits = typeof cep === "string" ? cep.replace(/\D/g, "") : "";
  if (digits.length !== 8) return null;
  const get = async (url: string) => {
    const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(3000), headers: { Accept: "application/json" } });
    return res.ok ? (await res.json()) as Record<string, unknown> : null;
  };
  try {
    const v = await get(`https://viacep.com.br/ws/${digits}/json/`);
    if (v && !v["erro"] && typeof v["localidade"] === "string" && typeof v["uf"] === "string") return { city: v["localidade"], region: v["uf"].toUpperCase() };
  } catch { /* tenta a reserva */ }
  try {
    const b = await get(`https://brasilapi.com.br/api/cep/v1/${digits}`);
    if (b && typeof b["city"] === "string" && typeof b["state"] === "string") return { city: b["city"], region: b["state"].toUpperCase() };
  } catch { /* sem destino */ }
  return null;
}
