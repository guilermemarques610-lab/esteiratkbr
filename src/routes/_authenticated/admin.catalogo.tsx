import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { authorizeCatalog } from "@/lib/catalog.functions";
import { getStoreEditorState, saveStoreDraft, publishStoreDraft, restoreStoreVersion, type StoreContent } from "@/lib/store-editor.functions";
import { CartProvider } from "@/lib/cart";
import { Storefront } from "@/components/store/Storefront";

export const Route = createFileRoute("/_authenticated/admin/catalogo")({
  loader: () => authorizeCatalog(),
  head: () => ({ meta: [
    { title: "Editor da loja — Painel" },
    { name: "description", content: "Editor privado da loja com rascunho e publicação." },
    { property: "og:title", content: "Editor da loja — Painel" },
    { property: "og:description", content: "Editor privado da loja com rascunho e publicação." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: Editor,
});

const TABS = [
  { id: "loja", label: "Loja" },
  { id: "produtos", label: "Produtos" },
  { id: "pagina", label: "Página do produto" },
  { id: "carrinho", label: "Carrinho" },
  { id: "checkout", label: "Checkout" },
] as const;
type Tab = (typeof TABS)[number]["id"];

function Editor() {
  const load = useServerFn(getStoreEditorState);
  const save = useServerFn(saveStoreDraft);
  const publish = useServerFn(publishStoreDraft);
  const restore = useServerFn(restoreStoreVersion);
  const [state, setState] = useState<Awaited<ReturnType<typeof getStoreEditorState>> | null>(null);
  const [draft, setDraft] = useState<StoreContent>({});
  const [tab, setTab] = useState<Tab>("loja");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [preview, setPreview] = useState<"desktop" | "mobile">("desktop");

  const refresh = async () => {
    const s = await load();
    setState(s);
    setDraft(s.draft);
  };
  useEffect(() => { refresh().catch((e) => setMsg(String(e?.message ?? e))); }, []);

  const dirty = useMemo(() => state && JSON.stringify(draft) !== JSON.stringify(state.draft), [draft, state]);
  const unpublished = useMemo(() => state && JSON.stringify(state.draft) !== JSON.stringify(state.published), [state]);

  const run = async (label: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(label); setMsg(null);
    try { await fn(); await refresh(); setMsg(ok); }
    catch (e: any) { setMsg(e?.message ?? "Algo deu errado."); }
    finally { setBusy(null); }
  };

  const setField = (key: string, value: string) => setDraft((d) => ({ ...d, [key]: value }));

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-20 flex flex-wrap items-center gap-2 border-b bg-background px-4 py-3">
        <h1 className="mr-2 text-lg font-semibold">Editor da loja</h1>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${dirty ? "bg-destructive/15 text-destructive" : unpublished ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
          {dirty ? "Alterações não salvas" : unpublished ? "Rascunho com mudanças não publicadas" : "Rascunho igual à loja no ar"}
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          <button className="rounded-md border px-3 py-1.5 text-sm" onClick={() => setShowHistory((v) => !v)}>Histórico</button>
          <button className="rounded-md border px-3 py-1.5 text-sm" onClick={() => setPreview((p) => (p === "desktop" ? "mobile" : "desktop"))}>
            Visualizar: {preview === "desktop" ? "computador" : "celular"}
          </button>
          <button disabled={!dirty || !!busy} className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-50"
            onClick={() => run("save", () => save({ data: { content: draft } }), "Rascunho salvo.")}>
            {busy === "save" ? "Salvando…" : "Salvar rascunho"}
          </button>
          <button disabled={!!dirty || !unpublished || !!busy} className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground disabled:opacity-50"
            onClick={() => confirm("Publicar o rascunho na loja no ar?") && run("pub", () => publish(), "Publicado.")}>
            {busy === "pub" ? "Publicando…" : "Publicar alterações"}
          </button>
        </div>
      </header>

      {msg && <p className="px-4 pt-3 text-sm text-muted-foreground">{msg}</p>}

      {showHistory && state && (
        <section className="mx-4 mt-3 rounded-lg border bg-background p-3">
          <h2 className="mb-2 text-sm font-semibold">Versões publicadas</h2>
          {state.history.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma publicação ainda.</p> : (
            <ul className="space-y-1 text-sm">
              {state.history.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-2">
                  <span>Versão {h.version} — {new Date(h.created_at).toLocaleString("pt-BR")}</span>
                  <button className="rounded border px-2 py-0.5 text-xs" disabled={!!busy}
                    onClick={() => confirm("Trazer essa versão de volta para o rascunho?") && run("restore", () => restore({ data: { id: h.id } }), "Versão carregada no rascunho.")}>
                    Restaurar no rascunho
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <nav className="flex gap-1 overflow-x-auto px-4 pt-3">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`whitespace-nowrap rounded-t-md border-b-2 px-3 py-2 text-sm ${tab === t.id ? "border-primary font-semibold" : "border-transparent text-muted-foreground"}`}>
            {t.label}
          </button>
        ))}
      </nav>

      <div className="grid gap-4 p-4 lg:grid-cols-[340px_1fr]">
        <aside className="rounded-lg border bg-background p-4">
          {!state ? <p className="text-sm text-muted-foreground">Carregando…</p> : tab === "loja" ? (
            <div className="space-y-3">
              <Field label="Nome da loja" value={String(draft["storeName"] ?? "")} onChange={(v) => setField("storeName", v)} />
              <Field label="Aviso no topo" value={String(draft["topNotice"] ?? "")} onChange={(v) => setField("topNotice", v)} />
              <p className="text-xs text-muted-foreground">Tudo aqui fica só no rascunho. A loja no ar não muda até você publicar.</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Os campos de “{TABS.find((t) => t.id === tab)?.label}” chegam nas próximas etapas.</p>
          )}
        </aside>
        <section className="overflow-hidden rounded-lg border bg-background">
          <div className={`catalog-preview mx-auto ${preview === "mobile" ? "max-w-[390px] border-x" : ""}`}>
            <CartProvider><Storefront /></CartProvider>
          </div>
        </section>
      </div>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      <input className="w-full rounded-md border bg-background px-3 py-2" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
