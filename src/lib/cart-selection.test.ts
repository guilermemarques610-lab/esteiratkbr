import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { reconcileCartSelection } from "./cart-selection";

describe("seleção de itens do carrinho", () => {
  it("não seleciona novamente um produto desmarcado ao alterar quantidade", () => {
    assert.deepEqual(reconcileCartSelection(["ref-20451-0"], ["ref-20449-0", "ref-20451-0"], ["ref-20449-0", "ref-20451-0"]), ["ref-20451-0"]);
  });
  it("seleciona apenas itens novos e retira itens removidos", () => {
    assert.deepEqual(reconcileCartSelection(["ref-20449-0"], ["ref-20449-0"], ["ref-20455-1"]), ["ref-20455-1"]);
  });
});