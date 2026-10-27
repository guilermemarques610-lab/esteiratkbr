import { STORE_ENTRY_PRODUCT_ID } from "./store-entry";
/** Campaign parameters survive, but cannot override the advertised offer. */
export function verificationDestination(search: string, hash = "") {
  const params = new URLSearchParams(search);
  params.set("id", STORE_ENTRY_PRODUCT_ID);
  params.delete("add");
  return `/produto?${params.toString()}${hash ? (hash.startsWith("#") ? hash : `#${hash}`) : ""}`;
}