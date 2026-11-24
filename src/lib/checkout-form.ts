export function checkoutNameError(raw: string): string | null {
  const value = raw.trim();
  if (!value) return "Informe seu nome.";
  if (value.length < 2 || !/[\p{L}]/u.test(value)) return "Digite um nome válido.";
  return null;
}
