import { describe, it, expect } from "vitest";
import { publicSiteUrl } from "./pix.functions";

describe("publicSiteUrl", () => {
  it("usa o endereço https configurado", () => {
    expect(publicSiteUrl("https://minhaloja.com/")).toBe("https://minhaloja.com");
  });
  it("ignora valor sem https e volta para a loja publicada", () => {
    expect(publicSiteUrl("placeholder")).toBe("https://larachadoshop.lovable.app");
    expect(publicSiteUrl("http://localhost:8080")).toBe("https://larachadoshop.lovable.app");
    expect(publicSiteUrl(undefined)).toBe("https://larachadoshop.lovable.app");
  });
});
