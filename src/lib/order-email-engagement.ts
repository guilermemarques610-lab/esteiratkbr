/** Browser-safe rules for the admin "Aberturas" column of the email history. */
export type EmailSendRow = {
  status: string;
  tracking_enabled: boolean;
  open_count: number;
  first_opened_at: string | null;
  last_opened_at: string | null;
  click_count: number;
  first_clicked_at: string | null;
};

export type EmailEngagement =
  | { kind: "nao_enviado" }
  | { kind: "sem_dados" }
  | { kind: "nao_viu" }
  | { kind: "viu"; opens: number; clicked: boolean; lastAt: string | null };

/** A click on the email button also proves the buyer saw the email, even when images were blocked. */
export function emailEngagement(row: EmailSendRow): EmailEngagement {
  if (row.status !== "enviado" && row.status !== "reclamou") return { kind: "nao_enviado" };
  if (!row.tracking_enabled) return { kind: "sem_dados" };
  const clicked = row.click_count > 0 || row.first_clicked_at !== null;
  const opened = row.open_count > 0 || row.first_opened_at !== null;
  if (!opened && !clicked) return { kind: "nao_viu" };
  return { kind: "viu", opens: Math.max(row.open_count, 1), clicked, lastAt: row.last_opened_at ?? row.first_clicked_at };
}

export const EMAIL_STATUS_LABEL: Record<string, string> = {
  enviando: "Enviando",
  enviado: "Enviado",
  bloqueado: "Bloqueado",
  erro: "Erro",
  voltou: "Voltou",
  reclamou: "Marcado como spam",
};
