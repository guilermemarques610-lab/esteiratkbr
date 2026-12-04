/** Ordem do rodízio de plataformas Pix quando a ativa recusa a emissão. */
export const PIX_ROTATION_ORDER = ["kirvus", "hidefy", "paradise", "lulapay", "freepay", "korvex", "pantherpay"] as const;

/** Falhas de dados do comprador não mudam de plataforma: a próxima recusaria igual. */
const CUSTOMER_DATA_CATEGORIES = new Set(["invalid_document", "invalid_email", "invalid_phone", "amount_mismatch"]);

/** Troca só quando a resposta ou uma consulta autenticada confirma que nenhuma cobrança foi criada. */
export function shouldRotatePixProvider(status: number | null, category: string, confirmedNoCharge = false) {
  if (CUSTOMER_DATA_CATEGORIES.has(category)) return false;
  if (status === null && category === "transport") return confirmedNoCharge;
  if (category === "acquirer_unavailable") return true;
  return status !== null && status >= 400 && status < 500;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RotationGateway = { provider: string; validate: (input: any) => void };

export async function nextRotationGateway<G extends RotationGateway>(
  tried: Set<string>,
  load: (provider: string) => Promise<G | null>,
  input: unknown,
): Promise<G | null> {
  for (const provider of PIX_ROTATION_ORDER) {
    if (tried.has(provider)) continue;
    tried.add(provider);
    const gateway = await load(provider).catch(() => null);
    if (!gateway) continue;
    try { gateway.validate(input); } catch { continue; }
    return gateway;
  }
  return null;
}
