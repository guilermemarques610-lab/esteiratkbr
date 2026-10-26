import { describe, expect, test } from "bun:test";
import { verificationDestination } from "./verification-destination";

describe("verification offer destination", () => {
  test("opens the ergonomic treadmill rather than the storefront", () => {
    expect(verificationDestination("")).toBe("/produto?id=ref-20455");
  });
  test("preserves campaign attribution without opening a purchase sheet", () => {
    const destination = verificationDestination("?ttclid=campaign123&utm_source=tiktok&id=ref-20449&add=1");
    const url = new URL(destination, "https://example.com");
    expect(url.pathname).toBe("/produto");
    expect(url.searchParams.get("id")).toBe("ref-20455");
    expect(url.searchParams.get("ttclid")).toBe("campaign123");
    expect(url.searchParams.get("utm_source")).toBe("tiktok");
    expect(url.searchParams.has("add")).toBe(false);
  });
});