export function reconcileCartSelection(selected: string[], previousIds: string[], currentIds: string[]) {
  return [...selected.filter((id) => currentIds.includes(id)), ...currentIds.filter((id) => !previousIds.includes(id))];
}