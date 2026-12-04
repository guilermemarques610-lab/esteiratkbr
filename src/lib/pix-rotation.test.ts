import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { nextRotationGateway, shouldRotatePixProvider } from "./pix-rotation";

const gw = (provider: string) => ({ provider, validate: () => {} });

describe("rodízio de Pix", () => {
  it("Kirvus falhou → vai para HideFy", async () => {
    assert.equal((await nextRotationGateway(new Set(["kirvus"]), async (p) => gw(p), {}))?.provider, "hidefy");
  });
  it("HideFy falhou depois da Kirvus → vai para Paradise", async () => {
    assert.equal((await nextRotationGateway(new Set(["kirvus", "hidefy"]), async (p) => gw(p), {}))?.provider, "paradise");
  });
  it("pula plataforma sem chave", async () => {
    assert.equal((await nextRotationGateway(new Set(["kirvus"]), async (p) => (p === "hidefy" ? null : gw(p)), {}))?.provider, "paradise");
  });
  it("não troca em falha ambígua nem em dado errado do comprador", () => {
    assert.equal(shouldRotatePixProvider(null, "provider_failure"), false);
    assert.equal(shouldRotatePixProvider(null, "transport"), false);
    assert.equal(shouldRotatePixProvider(null, "transport", true), true);
    assert.equal(shouldRotatePixProvider(502, "provider_failure"), false);
    assert.equal(shouldRotatePixProvider(422, "invalid_document"), false);
    assert.equal(shouldRotatePixProvider(422, "provider_failure"), true);
    assert.equal(shouldRotatePixProvider(502, "acquirer_unavailable"), true);
  });
});
