import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { paymentCustomerErrors, requirePaymentCustomer, validPaymentDocument } from "./payment-customer";

describe("real customer details for Pix", () => {
  it("requires the shopper's email instead of inventing one", () => {
    assert.equal(paymentCustomerErrors({}).email, "Informe seu e-mail para gerar o Pix.");
    assert.throws(() => requirePaymentCustomer({}));
  });
  it("leaves the CPF optional, the shopper decides whether to share it", () => {
    assert.equal(paymentCustomerErrors({ email: "local@example.com" }).cpf, undefined);
    assert.doesNotThrow(() => requirePaymentCustomer({ email: "local@example.com" }));
    assert.equal(paymentCustomerErrors({ email: "local@example.com", documento: "529.982.247-25" }).cpf, undefined);
  });
  it("still rejects an invalid document when the shopper provides one", () => {
    assert.equal(validPaymentDocument("00000000000"), false);
    assert.equal(validPaymentDocument("12345678901"), false);
    assert.equal(paymentCustomerErrors({ email: "local@example.com", cpf: "12345678901" }).cpf, "CPF ou CNPJ inválido. Verifique o número ou deixe em branco.");
    assert.throws(() => requirePaymentCustomer({ email: "local@example.com", cpf: "12345678901" }));
  });
  it("checks local-only document fixtures, including masks and check digits", () => {
    assert.equal(validPaymentDocument("529.982.247-25"), true);
    assert.equal(validPaymentDocument("52998224724"), false);
    assert.equal(validPaymentDocument("11.222.333/0001-81"), true);
    assert.equal(validPaymentDocument("11222333000180"), false);
  });
});