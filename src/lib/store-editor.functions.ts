import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type StoreContent = { [key: string]: string };

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error) throw error;
  if (data !== true) throw new Error("Acesso restrito ao administrador.");
}

/** Lê rascunho, versão publicada e histórico (RLS de admin). */
export const getStoreEditorState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const sb = context.supabase;
    const [{ data: rows, error }, { data: history, error: hErr }] = await Promise.all([
      sb.from("store_config").select("id, content, version, updated_at"),
      sb.from("store_config_versions").select("id, version, note, created_at").order("created_at", { ascending: false }).limit(20),
    ]);
    if (error) throw error;
    if (hErr) throw hErr;
    const draft = rows?.find((r: any) => r.id === "draft");
    const published = rows?.find((r: any) => r.id === "published");
    return {
      draft: (draft?.content ?? {}) as StoreContent,
      draftUpdatedAt: (draft?.updated_at ?? null) as string | null,
      published: (published?.content ?? {}) as StoreContent,
      publishedVersion: (published?.version ?? 0) as number,
      history: (history ?? []) as { id: string; version: number; note: string | null; created_at: string }[],
    };
  });

export const saveStoreDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { content: StoreContent }) => {
    if (!input || typeof input.content !== "object" || Array.isArray(input.content)) throw new Error("Conteúdo inválido.");
    if (JSON.stringify(input.content).length > 500_000) throw new Error("Rascunho grande demais.");
    return input;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("store_config")
      .update({ content: data.content as never, updated_at: new Date().toISOString(), updated_by: context.userId })
      .eq("id", "draft");
    if (error) throw error;
    return { ok: true };
  });

/** Copia o rascunho para a versão publicada e guarda um snapshot no histórico. */
export const publishStoreDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const sb = context.supabase;
    const { data: rows, error } = await sb.from("store_config").select("id, content, version");
    if (error) throw error;
    const draft = rows?.find((r: any) => r.id === "draft");
    const published = rows?.find((r: any) => r.id === "published");
    const next = (published?.version ?? 0) + 1;
    const { error: vErr } = await sb.from("store_config_versions")
      .insert({ version: next, content: draft?.content ?? {}, note: "Publicação", created_by: context.userId });
    if (vErr) throw vErr;
    const { error: pErr } = await sb.from("store_config")
      .update({ content: draft?.content ?? {}, version: next, updated_at: new Date().toISOString(), updated_by: context.userId })
      .eq("id", "published");
    if (pErr) throw pErr;
    return { version: next };
  });

/** Carrega uma versão do histórico de volta para o rascunho (não publica). */
export const restoreStoreVersion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => {
    if (!/^[0-9a-f-]{36}$/i.test(input?.id ?? "")) throw new Error("Versão inválida.");
    return input;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: v, error } = await context.supabase.from("store_config_versions").select("content").eq("id", data.id).maybeSingle();
    if (error) throw error;
    if (!v) throw new Error("Versão não encontrada.");
    const { error: uErr } = await context.supabase.from("store_config")
      .update({ content: v.content, updated_at: new Date().toISOString(), updated_by: context.userId }).eq("id", "draft");
    if (uErr) throw uErr;
    return { ok: true };
  });
