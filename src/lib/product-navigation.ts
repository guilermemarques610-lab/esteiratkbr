/** Return to the public menu without reopening a purchase sheet or old trail. */
export function catalogSearch(search: Record<string, unknown>) {
  const { id: _id, add: _add, trail: _trail, ...campaign } = search;
  return campaign;
}

export function nextProductSearch(search: Record<string, unknown>, _currentId: string, nextId: string) {
  return { ...catalogSearch(search), id: nextId };
}