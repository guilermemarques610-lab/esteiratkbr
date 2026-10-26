/** Campaign parameters survive, but cannot override the advertised offer. */
export function verificationDestination(search: string, hash = "") {
  const params = new URLSearchParams(search);
  params.set("id", "ref-20455");
  params.delete("add");
  return `/produto?${params.toString()}${hash ? (hash.startsWith("#") ? hash : `#${hash}`) : ""}`;
}