import { it } from "node:test";
import assert from "node:assert/strict";
import { getPostPurchaseDestination } from "./post-purchase-flow";
import {
  DOWNSELL_BIKE_ID,
  DOWNSELL_BOX_ID,
  DOWNSELL_JBL_FINAL_ID,
  DOWNSELL_JBL_ID,
  UPSELL_BIKE_ID,
  UPSELL_OFFER_ID,
} from "@/data/products";

it("Front da esteira vai direto para Obrigado, sem upsell", () => {
  assert.equal(getPostPurchaseDestination([{ id: "ref-20455-0" }]), "/obrigado");
});

it("Up1 aceito ou seu pop-up segue para Up2", () => {
  assert.equal(getPostPurchaseDestination([{ id: UPSELL_BIKE_ID }]), "/upsell2");
  assert.equal(getPostPurchaseDestination([{ id: DOWNSELL_BIKE_ID }]), "/upsell2");
});

it("Up2 aceito ou seu pop-up termina em Obrigado", () => {
  assert.equal(getPostPurchaseDestination([{ id: UPSELL_OFFER_ID }]), "/obrigado");
  assert.equal(getPostPurchaseDestination([{ id: DOWNSELL_BOX_ID }]), "/obrigado");
});

it("Downsell aceito ou seu pop-up termina em Obrigado", () => {
  assert.equal(getPostPurchaseDestination([{ id: DOWNSELL_JBL_ID }]), "/obrigado");
  assert.equal(getPostPurchaseDestination([{ id: DOWNSELL_JBL_FINAL_ID }]), "/obrigado");
});

it("compra fora do funil mantém o rastreio", () => {
  assert.equal(getPostPurchaseDestination([{ id: "ref-20449" }]), null);
});
