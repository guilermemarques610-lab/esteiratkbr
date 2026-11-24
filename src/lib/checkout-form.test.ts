import { describe, expect, it } from "vitest";
import { checkoutNameError } from "./checkout-form";

describe("nome no checkout", () => {
  it("aceita nome sem sobrenome", () => {
    expect(checkoutNameError("Madalena")).toBeNull();
  });

  it("aceita nome com acentos", () => {
    expect(checkoutNameError("José")).toBeNull();
  });

  it("continua exigindo um nome preenchido", () => {
    expect(checkoutNameError("   ")).toBe("Informe seu nome.");
  });

  it("recusa valores que não contêm letras", () => {
    expect(checkoutNameError("123")).toBe("Digite um nome válido.");
  });
});
