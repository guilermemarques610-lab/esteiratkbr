import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { toProductRow } from "./clone-import";

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error) throw error;
  if (data !== true) throw new Error("Acesso restrito ao administrador.");
}

/** Admin pastes the JSON captured by the extension; RLS (admin write) applies. */
export const importClonedProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { json: string }) => {
    if (typeof input?.json !== "string" || input.json.length > 500_000) throw new Error("Conteúdo inválido.");
    return input;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    let parsed: unknown;
    try { parsed = JSON.parse(data.json); } catch { throw new Error("O texto colado não é um JSON válido."); }
    const row = toProductRow(parsed);
    const { error } = await context.supabase.from("products").upsert(row, { onConflict: "id" });
    if (error) throw new Error(error.message);
    return { id: row.id, title: row.title };
  });

export const listClonedProducts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase.from("products")
      .select("id,title,price,images,created_at").order("created_at", { ascending: false }).limit(100);
    if (error) throw new Error(error.message);
    return (data ?? []).map((p: any) => ({ id: p.id as string, title: p.title as string, price: Number(p.price), image: (p.images?.[0] ?? null) as string | null }));
  });

export const deleteClonedProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => ({ id: String(input?.id ?? "").slice(0, 80) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("products").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
