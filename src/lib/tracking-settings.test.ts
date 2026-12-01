import { describe, it, expect, vi } from "vitest";
import { activateTrackingPlatform, readTrackingSettings } from "./tracking-settings.server";
import { trackingEmailAction, type TrackingEmailProvider } from "./tracking-email-providers";

const configured = { trackr: true, trackerorders: true };
function context(admin = true) {
  let active: TrackingEmailProvider = "trackr";
  const rpc = vi.fn(async (name: string, input: Record<string, unknown>) => {
    if (name === "has_role") return { data: admin, error: null };
    if (name === "select_tracking_email_provider") {
      active = input["_provider"] as TrackingEmailProvider;
      return { data: null, error: null };
    }
    throw new Error("Unexpected RPC");
  });
  const client = {
    rpc,
    from: () => { const chain = { select: () => chain, eq: () => chain, single: async () => ({ data: { active_provider: active }, error: null }) }; return chain; },
  };
  return { ctx: { supabase: client, userId: "synthetic-admin" } as unknown as Parameters<typeof readTrackingSettings>[0], rpc };
}
describe("Seleção de plataforma de rastreio", () => {
  it("troca a plataforma com uma única operação atômica e lê a seleção de volta", async () => {
    const { ctx, rpc } = context();
    await activateTrackingPlatform(ctx, "trackerorders", configured);
    expect(rpc.mock.calls.filter(([name]) => name === "select_tracking_email_provider")).toEqual([["select_tracking_email_provider", { _provider: "trackerorders" }]]);
    expect((await readTrackingSettings(ctx, configured)).activeProvider).toBe("trackerorders");
    await activateTrackingPlatform(ctx, "trackr", configured);
    expect((await readTrackingSettings(ctx, configured)).activeProvider).toBe("trackr");
  });
  it("só o administrador pode ler ou alterar a plataforma", async () => {
    const { ctx, rpc } = context(false);
    await expect(readTrackingSettings(ctx, configured)).rejects.toThrow("Acesso restrito");
    await expect(activateTrackingPlatform(ctx, "trackerorders", configured)).rejects.toThrow("Acesso restrito");
    expect(rpc.mock.calls.some(([name]) => name === "select_tracking_email_provider")).toBe(false);
  });
  it("não ativa plataforma sem credenciais", async () => {
    const { ctx, rpc } = context();
    await expect(activateTrackingPlatform(ctx, "trackerorders", { trackr: true, trackerorders: false })).rejects.toThrow("credenciais");
    expect(rpc.mock.calls.some(([name]) => name === "select_tracking_email_provider")).toBe(false);
  });
  it("a resposta só contém seleção e indicadores de configuração", async () => {
    const { ctx } = context();
    expect(await readTrackingSettings(ctx, configured)).toEqual({ activeProvider: "trackr", configured: { trackr: true, trackerorders: true } });
  });
  it("cada compra vai para apenas uma plataforma", () => {
    expect(trackingEmailAction("trackr", true)).toBe("trackr");
    expect(trackingEmailAction("trackerorders", true)).toBe("trackerorders");
    expect(trackingEmailAction(null, true)).toBeNull();
  });
  it("trocar a plataforma não redireciona a nova tentativa de uma compra antiga", async () => {
    const { ctx } = context();
    const original = "trackerorders";
    await activateTrackingPlatform(ctx, "trackr", configured);
    expect((await readTrackingSettings(ctx, configured)).activeProvider).toBe("trackr");
    expect(trackingEmailAction(original, false)).toBe("trackerorders");
    expect(trackingEmailAction("trackr", false)).toBeNull();
  });
});