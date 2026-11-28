import { getCatalogItem, orderBumps, shippingOptions, type Product } from "@/data/products";
import { catalogItemFromProduct } from "./imported-catalog";
import { MAX_ITEM_QUANTITY } from "./quantity";

export function validatePaymentItems(items: { id: string; quantity: number }[], importedProducts: Product[] = []) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 40) throw new Error("Carrinho inválido.");
  for (const offer of orderBumps) {
    if (offer.onlyForProductId && items.some((item) => item.id === offer.id) && !items.some((item) => item.id === offer.onlyForProductId || item.id.replace(/-\d+$/, "") === offer.onlyForProductId)) {
      throw new Error("Oferta indisponível para este produto.");
    }
  }
  const ids = new Set<string>();
  return items.map((item) => {
    const canonical = typeof item?.id === "string"
      ? getCatalogItem(item.id) ?? importedProducts.map((product) => catalogItemFromProduct(product, item.id)).find(Boolean)
      : undefined;
    if (!canonical || ids.has(item.id)) throw new Error("Produto inválido no pedido.");
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_ITEM_QUANTITY) throw new Error("Quantidade inválida.");
    ids.add(item.id);
    return { id: canonical.id, title: canonical.title.slice(0, 120), quantity: item.quantity, price: canonical.price };
  });
}

export function resolveShipping(id?: string, legacyFee = 0) {
  const option = id ? shippingOptions.find((o) => o.id === id) : shippingOptions.find((o) => o.preco === legacyFee);
  if (!option) throw new Error("Opção de frete inválida.");
  return option;
}

export function paymentAmountMatches(expected: number, actual: number) {
  return Number.isFinite(expected) && Number.isFinite(actual) && expected > 0 && Math.round(expected * 100) === Math.round(actual * 100);
}