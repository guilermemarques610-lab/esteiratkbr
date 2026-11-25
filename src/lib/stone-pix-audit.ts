export const STONE_PIX_ORIGIN = "https://pix.stone.com.br";
export const STONE_DISCOVERY_URL = `${STONE_PIX_ORIGIN}/pix/v2/discovery/keys`;

export const stoneAuditOutcomes = [
  "matched_paid",
  "matched_unpaid",
  "paid_missing_locally",
  "paid_missing_stone",
  "amount_mismatch",
  "check_failed",
] as const;

export type StoneAuditOutcome = (typeof stoneAuditOutcomes)[number];

const UUID_PATTERN = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const stoneLocationPattern = new RegExp(
  `(?:https?://)?pix\\.stone\\.com\\.br/pix/v2/(${UUID_PATTERN})`,
  "i",
);

/** Extrai somente a location UUID; nunca devolve o BR Code ou dados do recebedor. */
export function extractStoneLocationId(pixQrCode: string): string | null {
  const match = stoneLocationPattern.exec(pixQrCode);
  return match?.[1]?.toLowerCase() ?? null;
}

/** Converte o decimal assinado pela Stone sem depender de ponto flutuante. */
export function stoneAmountToCents(value: unknown): number | null {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0) return null;
    value = value.toFixed(2);
  }
  if (typeof value !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(value.trim())) return null;
  const [whole = "", fraction = ""] = value.trim().split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

export function classifyStoneAudit(
  orderStatus: string,
  orderAmountCents: number,
  stoneStatus: string,
  stoneAmountCents: number,
): Exclude<StoneAuditOutcome, "check_failed"> {
  if (orderAmountCents !== stoneAmountCents) return "amount_mismatch";
  const stonePaid = stoneStatus.trim().toUpperCase() === "CONCLUIDA";
  const localPaid = orderStatus.trim().toLowerCase() === "pago";
  if (stonePaid && !localPaid) return "paid_missing_locally";
  if (!stonePaid && localPaid) return "paid_missing_stone";
  return stonePaid ? "matched_paid" : "matched_unpaid";
}

export function isStoneDivergence(outcome: StoneAuditOutcome): boolean {
  return outcome === "paid_missing_locally" || outcome === "paid_missing_stone" || outcome === "amount_mismatch";
}

export type StoneAuditSummaryRow = {
  order_status: string;
  order_amount_cents: number;
  stone_status: string | null;
  stone_amount_cents: number | null;
  outcome: StoneAuditOutcome;
};

export function summarizeStoneAudits(rows: StoneAuditSummaryRow[]) {
  const count = (outcome: StoneAuditOutcome) => rows.filter(row => row.outcome === outcome).length;
  const paidProcessor = rows.filter(row => row.stone_status?.trim().toUpperCase() === "CONCLUIDA").length;
  const paidGateway = rows.filter(row => row.order_status.trim().toLowerCase() === "pago").length;
  const divergent = rows.filter(row => isStoneDivergence(row.outcome)).length;
  const missingProcessorCents = rows
    .filter(row => row.outcome === "paid_missing_locally")
    .reduce((total, row) => total + (row.stone_amount_cents ?? row.order_amount_cents), 0);
  return {
    audited: rows.length,
    matchedPaid: count("matched_paid"),
    matchedUnpaid: count("matched_unpaid"),
    paidMissingLocally: count("paid_missing_locally"),
    paidMissingStone: count("paid_missing_stone"),
    amountMismatch: count("amount_mismatch"),
    failed: count("check_failed"),
    paidProcessor,
    paidGateway,
    divergent,
    missingProcessorCents,
    divergencePercent: paidProcessor ? (divergent / paidProcessor) * 100 : 0,
  };
}
