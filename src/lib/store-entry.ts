/** Public navigation always returns to the advertised product, not the private catalog. */
export const STORE_ENTRY_PRODUCT_ID = "ref-20455";

export function storeEntrySearch(search: Record<string, unknown>) {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(search)) {
    if (typeof value === "string" && key !== "add") result[key] = value;
  }
  result["id"] = STORE_ENTRY_PRODUCT_ID;
  return result;
}