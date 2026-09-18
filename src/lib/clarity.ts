import Clarity from "@microsoft/clarity";

/**
 * Código do projeto no Microsoft Clarity (clarity.microsoft.com).
 * Enquanto estiver vazio, o Clarity não carrega — a loja funciona normal.
 */
export const CLARITY_PROJECT_ID = "yk22s7xscx";

let started = false;

/** Liga o Clarity no navegador (grava sessões, cliques e erros de JavaScript). */
export function startClarity() {
  if (started || typeof window === "undefined") return;
  if (!CLARITY_PROJECT_ID) return;
  started = true;
  try {
    Clarity.init(CLARITY_PROJECT_ID);
  } catch {
    /* Clarity nunca pode quebrar a loja */
  }
}

/** Marca a sessão com dados úteis (ex.: etapa da loja). */
export function clarityTag(key: string, value: string) {
  if (!started || typeof window === "undefined") return;
  try {
    Clarity.setTag(key, value);
  } catch {
    /* ignore */
  }
}
