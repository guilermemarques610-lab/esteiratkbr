/** The same identity checks run before checkout submission and provider calls. */
export function validPaymentDocument(value: string): boolean {
  const raw = value.replace(/\D/g, "");
  if (!/^\d{11}$|^\d{14}$/.test(raw) || /^(\d)\1+$/.test(raw)) return false;
  const digits = raw.split("").map(Number);
  if (raw.length === 11) {
    const check = (length: number) => {
      const sum = digits.slice(0, length).reduce((total, digit, i) => total + digit * (length + 1 - i), 0);
      const remainder = (sum * 10) % 11;
      return remainder === 10 ? 0 : remainder;
    };
    return check(9) === digits[9] && check(10) === digits[10];
  }
  const check = (length: number) => {
    let weight = length - 7;
    const sum = digits.slice(0, length).reduce((total, digit) => {
      const next = total + digit * weight;
      weight = weight === 2 ? 9 : weight - 1;
      return next;
    }, 0);
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };
  return check(12) === digits[12] && check(13) === digits[13];
}

export function paymentCustomerErrors(customer: Record<string, string>) {
  const errors: Partial<Record<"email" | "cpf", string>> = {};
  const email = (customer['email'] ?? "").trim();
  const document = customer['documento'] || customer['cpf'] || "";
  if (!email) errors.email = "Informe seu e-mail para gerar o Pix.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = "E-mail inválido. Ex: nome@dominio.com";
  // CPF/CNPJ is required: the payment acquirers refuse Pix without the payer's document.
  if (!document.replace(/\D/g, "")) errors.cpf = "Informe seu CPF para gerar o Pix.";
  else if (!validPaymentDocument(document)) errors.cpf = "CPF ou CNPJ inválido. Verifique o número.";
  return errors;
}

export function requirePaymentCustomer(customer: Record<string, string>) {
  const errors = paymentCustomerErrors(customer);
  if (Object.keys(errors).length) throw new Error(Object.values(errors).join(" "));
}