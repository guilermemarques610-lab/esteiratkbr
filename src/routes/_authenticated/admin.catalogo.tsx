import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Monitor, Pencil, Smartphone } from "lucide-react";
import { authorizeCatalog } from "@/lib/catalog.functions";
import { getStoreEditorState, saveStoreDraft, publishStoreDraft, restoreStoreVersion, type StoreContent } from "@/lib/store-editor.functions";
import { createDefaultStoreContent } from "@/lib/store-editor-content";
import { EditorPreview, type EditorTab, type EditorTarget } from "@/components/admin/store-editor/EditorPreview";
import { EditorFields } from "@/components/admin/store-editor/EditorFields";

export const Route = createFileRoute("/_authenticated/admin/catalogo")({
  loader: () => authorizeCatalog(),
  head: () => ({ meta: [
    { title: "Editor da loja — Painel" },
    { name: "description", content: "Editor visual privado da loja com prévia ao vivo, rascunho e publicação." },
    { property: "og:title", content: "Editor da loja — Painel" },
    { property: "og:description", content: "Edite a loja com pré-visualização imediata sem alterar a versão publicada." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: Editor,
});

const TABS: { id: EditorTab; label: string }[] = [
  { id: "loja", label: "Loja" },
  { id: "produtos", label: "Produtos" },
  { id: "pagina", label: "Página do produto" },
  { id: "carrinho", label: "Carrinho" },
  { id: "checkout", label: "Checkout" },
];

function Editor() {
  const load = useServerFn(getStoreEditorState);
  const save = useServerFn(saveStoreDraft);
  const publish = useServerFn(publishStoreDraft);
  const restore = useServerFn(restoreStoreVersion);
  const [state, setState] = useState<Awaited<ReturnType<typeof getStoreEditorState>> | null>(null);
  const [draft, setDraft] = useState<StoreContent>(() => createDefaultStoreContent());
  const [tab, setTab] = useState<EditorTab>("loja");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [preview, setPreview] = useState<"desktop" | "mobile">("desktop");
  const [editMode, setEditMode] = useState(true);
  const [mobileView, setMobileView] = useState<"editor" | "preview">("editor");

  const refresh = async () => {
    const next = await load();
    setState(next);
    setDraft(next.draft);
    setSelectedProductId((current) => next.draft.products.some((item) => item.id === current) ? current : next.draft.products[0]?.id ?? "");
  };
  useEffect(() => { refresh().catch((reason) => setMsg(reason instanceof Error ? reason.message : String(reason))); }, []);

  const dirty = useMemo(() => !!state && JSON.stringify(draft) !== JSON.stringify(state.draft), [draft, state]);
  const unpublished = useMemo(() => !!state && JSON.stringify(state.draft) !== JSON.stringify(state.published), [state]);

  const run = async (label: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(label); setMsg(null);
    try { await fn(); await refresh(); setMsg(ok); }
    catch (reason) { setMsg(reason instanceof Error ? reason.message : "Algo deu errado."); }
    finally { setBusy(null); }
  };

  const focusEditor = (target: EditorTarget) => {
    setTab(target.tab);
    if (target.productId) setSelectedProductId(target.productId);
    setMobileView("editor");
    window.setTimeout(() => {
      const field = document.getElementById(target.fieldId);
      field?.focus();
      field?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  };

  const navigatePreview = (nextTab: EditorTab, productId?: string) => {
    if (productId) setSelectedProductId(productId);
    setTab(nextTab);
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-background px-4 py-3">
        <div className="mr-2">
          <h1 className="text-lg font-semibold">Editor da loja</h1>
          <p className="text-[11px] text-muted-foreground">A prévia muda agora; a loja no ar só muda ao publicar.</p>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${dirty ? "bg-destructive/15 text-destructive" : unpublished ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
          {dirty ? "Alterações não salvas" : unpublished ? "Rascunho com mudanças não publicadas" : "Rascunho igual à loja no ar"}
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" className="rounded-md border border-border px-3 py-1.5 text-sm" onClick={() => setShowHistory((value) => !value)}>Histórico</button>
          <button type="button" aria-pressed={editMode} className={`rounded-md border px-3 py-1.5 text-sm ${editMode ? "border-brand bg-brand/10 text-brand" : "border-border"}`} onClick={() => setEditMode((value) => !value)}>
            <Pencil className="mr-1 inline size-3.5" />{editMode ? "Edição na prévia ativa" : "Somente visualizar"}
          </button>
          <button type="button" className="rounded-md border border-border px-3 py-1.5 text-sm" onClick={() => setPreview((value) => value === "desktop" ? "mobile" : "desktop")}>
            {preview === "desktop" ? <Monitor className="mr-1 inline size-4" /> : <Smartphone className="mr-1 inline size-4" />}{preview === "desktop" ? "Computador" : "Celular"}
          </button>
          <button type="button" disabled={!dirty || !!busy} className="rounded-md border border-border px-3 py-1.5 text-sm disabled:opacity-50"
            onClick={() => run("save", () => save({ data: { content: draft } }), "Rascunho salvo. A loja publicada não foi alterada.")}>
            {busy === "save" ? "Salvando…" : "Salvar rascunho"}
          </button>
          <button type="button" disabled={!!dirty || !unpublished || !!busy} className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground disabled:opacity-50"
            onClick={() => confirm("Publicar o rascunho na loja no ar?") && run("pub", () => publish(), "Rascunho publicado.")}>
            {busy === "pub" ? "Publicando…" : "Publicar alterações"}
          </button>
        </div>
      </header>

      {msg && <p role="status" className="mt-3 rounded-md border border-border bg-background px-4 py-3 text-sm text-muted-foreground">{msg}</p>}

      {showHistory && state && <section className="mt-3 rounded-lg border border-border bg-background p-3">
        <h2 className="mb-2 text-sm font-semibold">Versões publicadas</h2>
        {state.history.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma publicação ainda.</p> : <ul className="space-y-1 text-sm">{state.history.map((item) => <li key={item.id} className="flex items-center justify-between gap-2"><span>Versão {item.version} — {new Date(item.created_at).toLocaleString("pt-BR")}</span><button type="button" className="rounded border border-border px-2 py-0.5 text-xs" disabled={!!busy} onClick={() => confirm("Trazer essa versão de volta para o rascunho?") && run("restore", () => restore({ data: { id: item.id } }), "Versão carregada no rascunho, sem publicar.")}>Restaurar no rascunho</button></li>)}</ul>}
      </section>}

      <div className="mt-3 flex rounded-lg border border-border bg-background p-1 lg:hidden" role="group" aria-label="Alternar editor e prévia">
        <button type="button" onClick={() => setMobileView("editor")} className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold ${mobileView === "editor" ? "bg-primary text-primary-foreground" : ""}`}>Editor</button>
        <button type="button" onClick={() => setMobileView("preview")} className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold ${mobileView === "preview" ? "bg-primary text-primary-foreground" : ""}`}>Pré-visualização</button>
      </div>

      <div className="mt-3 grid items-start gap-4 xl:grid-cols-[410px_minmax(0,1fr)]">
        <aside className={`rounded-lg border border-border bg-background xl:sticky xl:top-24 xl:max-h-[calc(100vh-120px)] xl:overflow-y-auto ${mobileView === "preview" ? "hidden xl:block" : ""}`}>
          <nav className="sticky top-0 z-20 flex gap-1 overflow-x-auto border-b border-border bg-background px-2" aria-label="Seções do editor">
            {TABS.map((item) => <button type="button" key={item.id} onClick={() => setTab(item.id)} className={`whitespace-nowrap border-b-2 px-3 py-3 text-xs ${tab === item.id ? "border-brand font-bold text-foreground" : "border-transparent text-muted-foreground"}`}>{item.label}</button>)}
          </nav>
          <div className="p-4">
            {!state ? <p role="status" className="text-sm text-muted-foreground">Carregando os dados reais da loja…</p> : <EditorFields content={draft} tab={tab} selectedProductId={selectedProductId} onSelectProduct={setSelectedProductId} onChange={setDraft} />}
          </div>
        </aside>
        <section aria-label="Pré-visualização da loja" className={`overflow-hidden rounded-lg border border-border bg-background xl:sticky xl:top-24 xl:max-h-[calc(100vh-120px)] xl:overflow-y-auto ${mobileView === "editor" ? "hidden xl:block" : ""}`}>
          <EditorPreview content={draft} tab={tab} selectedProductId={selectedProductId || draft.products[0]?.id || ""} editMode={editMode} device={preview} onEdit={focusEditor} onNavigate={navigatePreview} />
        </section>
      </div>
    </div>
  );
}
