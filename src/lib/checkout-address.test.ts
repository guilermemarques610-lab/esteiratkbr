import { it } from "node:test";
import assert from "node:assert/strict";
import { readCheckoutAddress, saveCheckoutAddress, parseCheckoutAddress, type CheckoutAddress } from "./checkout-address";

it("restores all saved address fields independently of cart changes", () => {
  const values = new Map<string, string>();
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
  const address: CheckoutAddress = { nome: "Teste Local", telefone: "", email: "", cpf: "", cep: "01001-000", estado: "SP", cidade: "São Paulo", bairro: "Sé", endereco: "Praça da Sé", numero: "100", complemento: "Apto 2" };
  saveCheckoutAddress(address, storage);
  assert.deepEqual(readCheckoutAddress(storage), address);
  saveCheckoutAddress({ ...address, numero: "200" }, storage);
  assert.equal(readCheckoutAddress(storage)?.numero, "200");
});

it("keeps the address during navigation even when storage is blocked", () => {
  const storage = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
  const address: CheckoutAddress = { nome: "Teste Local", telefone: "", email: "", cpf: "", cep: "01001-000", estado: "SP", cidade: "São Paulo", bairro: "Sé", endereco: "Praça da Sé", numero: "300", complemento: "" };
  saveCheckoutAddress(address, storage);
  assert.deepEqual(readCheckoutAddress(storage), address);
});

it("rejects corrupt or incomplete saved addresses", () => {
  assert.equal(parseCheckoutAddress('{"numero":"100"}'), null);
  assert.equal(parseCheckoutAddress("invalid"), null);
});