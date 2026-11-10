import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getPublicationIssues, normalizeStoreContent, type StoreContent } from "./store-editor-content";

export type { StoreContent } from "./store-editor-content";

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
    const [{ data: rows, error }, { data: history, error: historyError }] = await Promise.all([
      sb.from("store_config").select("id, content, version, updated_at"),
      sb.from("store_config_versions").select("id, version, note, created_at").order("created_at", { ascending: false }).limit(20),
    ]);
    if (error) throw error;
    if (historyError) throw historyError;
    const draft = rows?.find((row: any) => row.id === "draft");
    const published = rows?.find((row: any) => row.id === "published");
    return {
      draft: normalizeStoreContent(draft?.content),
      draftUpdatedAt: (draft?.updated_at ?? null) as string | null,
      published: normalizeStoreContent(published?.content),
      publishedVersion: (published?.version ?? 0) as number,
      history: (history ?? []) as { id: string; version: number; note: string | null; created_at: string }[],
    };
  });

export const saveStoreDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { content: StoreContent }) => {
    if (!input || typeof input.content !== "object" || Array.isArray(input.content)) throw new Error("Conteúdo inválido.");
    if (JSON.stringify(input.content).length > 4_000_000) throw new Error("Rascunho grande demais. Reduza as imagens enviadas.");
    return { content: normalizeStoreContent(input.content) };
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
    const draft = rows?.find((row: any) => row.id === "draft");
    const published = rows?.find((row: any) => row.id === "published");
    const content = normalizeStoreContent(draft?.content);
    const issues = getPublicationIssues(content);
    if (issues.length) throw new Error(`Publicação bloqueada: ${issues.join(" ")}`);
    const next = (published?.version ?? 0) + 1;
    const { error: versionError } = await sb.from("store_config_versions")
      .insert({ version: next, content: content as never, note: "Publicação", created_by: context.userId });
    if (versionError) throw versionError;
    const { error: publishError } = await sb.from("store_config")
      .update({ content: content as never, version: next, updated_at: new Date().toISOString(), updated_by: context.userId })
      .eq("id", "published");
    if (publishError) throw publishError;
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
    const { data: version, error } = await context.supabase.from("store_config_versions").select("content").eq("id", data.id).maybeSingle();
    if (error) throw error;
    if (!version) throw new Error("Versão não encontrada.");
    const { error: updateError } = await context.supabase.from("store_config")
      .update({ content: normalizeStoreContent(version.content) as never, updated_at: new Date().toISOString(), updated_by: context.userId }).eq("id", "draft");
    if (updateError) throw updateError;
    return { ok: true };
  });
