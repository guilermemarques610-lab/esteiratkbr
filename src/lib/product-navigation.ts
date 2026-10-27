import { STORE_ENTRY_PRODUCT_ID } from "./store-entry";

function productTrail(search: Record<string, unknown>): string[] {
  return typeof search['trail'] === "string"
    ? search['trail'].split(",").filter((id) => /^ref-\d+$/.test(id))
    : [];
}

export function nextProductSearch(search: Record<string, unknown>, currentId: string, nextId: string) {
  const { add: _add, trail: _trail, ...rest } = search;
  const trail = productTrail(search);
  if (currentId !== nextId) trail.push(currentId);
  return { ...rest, id: nextId, ...(trail.length ? { trail: trail.join(",") } : {}) };
}

export function previousProductSearch(search: Record<string, unknown>) {
  const { add: _add, trail: _trail, ...rest } = search;
  const trail = productTrail(search);
  const id = trail.pop() ?? STORE_ENTRY_PRODUCT_ID;
  return { ...rest, id, ...(trail.length ? { trail: trail.join(",") } : {}) };
}