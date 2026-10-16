import { describe, expect, it } from "bun:test";
import { product, orderBumps } from "./products";

describe("Cooktop da referência", () => {
  it("tem cinco bocas", () => {
    expect(product.specs.find((s) => s.label === "Bocas")?.value).toBe("5");
  });
  it("tem acendimento bivolt 127V/220V", () => {
    expect(product.specs.find((s) => s.label === "Alimentação do acendimento")?.value).toBe("Bivolt · 127V/220V");
  });
  it("não vende extras da oferta anterior", () => {
    expect(orderBumps.some((item) => item.id.startsWith("kit-extra-"))).toBe(false);
    expect(product.id).toBe("cooktop-itatiaia-essencial-5-bocas-preto-bivolt");
  });
});