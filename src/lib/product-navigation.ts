/** Return to the public menu without reopening a purchase sheet or old trail. */
export function catalogSearch(search: Record<string, unknown>) {
  const { id: _id, add: _add, trail: _trail, ...campaign } = search;
  return campaign;
}

function productTrail(search: Record<string, unknown>): string[] {
  return typeof search['trail'] === "string"
    ? search['trail'].split(",").filter((id) => /^ref-\d+$/.test(id)).slice(-30)
    : [];
}

export function nextProductSearch(search: Record<string, unknown>, currentId: string, nextId: string) {
  const trail = productTrail(search);
  if (currentId !== nextId) trail.push(currentId);
  return { ...catalogSearch(search), id: nextId, ...(trail.length ? { trail: trail.slice(-30).join(",") } : {}) };
}

export function previousProductDestination(search: Record<string, unknown>) {
  const trail = productTrail(search);
  const id = trail.pop();
  return id
    ? { to: "/produto" as const, search: { ...catalogSearch(search), id, ...(trail.length ? { trail: trail.join(",") } : {}) } }
    : { to: "/loja" as const, search: catalogSearch(search) };
}