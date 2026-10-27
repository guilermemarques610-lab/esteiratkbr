export function assertCatalogAdmin(hasRole: unknown, error: unknown) {
  if (error || hasRole !== true) throw new Error("Acesso restrito ao administrador.");
}