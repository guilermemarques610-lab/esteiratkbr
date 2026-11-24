import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, ExternalLink, Import, Puzzle, Trash2 } from "lucide-react";
import { deleteClonedProduct, importClonedProduct, listClonedProducts } from "@/lib/clone-import.functions";
import extensionAsset from "@/assets/clonador-extensao.zip.asset.json";

export const Route = createFileRoute("/_authenticated/admin/importar")({
  head: () => ({ meta: [
    { title: "Importar do TikTok | Lar Achadinhos" },
    { name: "description", content: "Clone produtos do TikTok Shop para o catálogo da loja." },
    { name: "robots", content: "noindex" },
    { property: "og:title", content: "Importar do TikTok" },
    { property: "og:description", content: "Clone produtos do TikTok Shop para a loja." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminImportar,
});

const PUBLISHED_URL = "";

function AdminImportar() {
  const qc = useQueryClient();
  const importFn = useServerFn(importClonedProduct);
  const listFn = useServerFn(listClonedProducts);
  const deleteFn = useServerFn(deleteClonedProduct);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [origin, setOrigin] = useState(PUBLISHED_URL);
  useEffect(() => { setOrigin(window.location.origin); }, []);

  const list = useQuery({ queryKey: ["admin", "cloned"], staleTime: 15_000, queryFn: () => listFn() });
  const save = useMutation({
    mutationFn: () => importFn({ data: { json: text } }),
    onSuccess: (r) => { setText(""); setMsg({ ok: true, text: `Produto "${r.title}" importado.` }); void qc.invalidateQueries({ queryKey: ["admin", "cloned"] }); },
    onError: (e) => setMsg({ ok: false, text: e instanceof Error ? e.message : "Não foi possível importar." }),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin", "cloned"] }),
  });

  const download = () => {
    fetch(extensionAsset.url)
      .then((r) => { if (!r.ok) throw new Error(`Falha no download (${r.status})`); return r.blob(); })
      .then((blob) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "clonador-extensao.zip"; a.click(); URL.revokeObjectURL(a.href); })
      .catch((e) => setMsg({ ok: false, text: e.message }));
  };

  return (
    <div className="space-y-8">
      <section>
        <p className="text-[11px] font-bold uppercase text-brand">Catálogo</p>
        <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Importar do TikTok</h1>
        <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">Clone produtos do TikTok Shop com a extensão do Chrome em 1 clique, ou cole aqui o produto copiado.</p>
      </section>

      <section className="admin-card p-5">
        <div className="flex items-center gap-2"><Puzzle className="size-4 text-brand" /><h2 className="text-base font-bold">Extensão de 1 clique</h2></div>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] text-muted-foreground">
          <li>Baixe a extensão e descompacte o arquivo.</li>
          <li>No Chrome, abra <code>chrome://extensions</code> e ligue o <b>Modo do desenvolvedor</b>.</li>
          <li>Clique em <b>Carregar sem compactação</b> e escolha a pasta descompactada.</li>
          <li>Clique no ícone da extensão e preencha o endereço da loja e a chave de importação.</li>
          <li>Abra um produto no TikTok Shop e clique no botão rosa <b>Clonar para a loja</b>.</li>
        </ol>
        <p className="mt-3 text-[13px]">Endereço da loja: <code className="break-all rounded bg-muted px-1.5 py-0.5">{origin}</code></p>
        <p className="mt-1 text-[12px] text-muted-foreground">Depois de publicar, use o endereço público da loja. A chave de importação é a que você salvou nos segredos do projeto.</p>
        <button type="button" onClick={download} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-[14px] font-bold text-brand-foreground"><Download className="size-4" />Baixar extensão</button>
      </section>

      <section className="admin-card p-5">
        <div className="flex items-center gap-2"><Import className="size-4 text-brand" /><h2 className="text-base font-bold">Colar produto</h2></div>
        <p className="mt-1 text-[13px] text-muted-foreground">Na extensão, use <b>Copiar produto</b> e cole aqui. Também aceita o JSON completo do produto.</p>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} placeholder='{"title": "...", "images": [...], "prices": ["R$ 44,00"]}'
          className="mt-3 w-full rounded-lg border border-input bg-background/60 p-3 font-mono text-[12px] outline-none focus:border-brand" />
        {msg && <p className={`mt-2 text-[13px] font-medium ${msg.ok ? "text-success" : "text-destructive"}`}>{msg.text}</p>}
        <button type="button" disabled={!text.trim() || save.isPending} onClick={() => { setMsg(null); save.mutate(); }}
          className="mt-3 rounded-lg bg-brand px-5 py-2.5 text-[14px] font-bold text-brand-foreground disabled:opacity-60">{save.isPending ? "Importando..." : "Importar produto"}</button>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold">Produtos importados</h2>
        {list.isLoading ? <p className="mt-3 text-[13px] text-muted-foreground">Carregando...</p>
          : (list.data ?? []).length === 0 ? (
            <p className="mt-3 rounded-lg border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">Nenhum produto importado ainda.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {list.data!.map((p) => (
                <li key={p.id} className="admin-card flex items-center gap-3 p-3">
                  {p.image ? <img src={p.image} alt="" className="size-12 rounded-md object-cover" referrerPolicy="no-referrer" /> : <div className="size-12 rounded-md bg-muted" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-bold">{p.title}</p>
                    <p className="text-[11px] text-muted-foreground">R$ {p.price.toFixed(2).replace(".", ",")} · {p.id}</p>
                  </div>
                  <a href={`/produto?id=${encodeURIComponent(p.id)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-[12px] font-semibold"><ExternalLink className="size-3.5" />Ver</a>
                  <button type="button" aria-label={`Excluir ${p.title}`} onClick={() => remove.mutate(p.id)} className="rounded-full border border-border p-2"><Trash2 className="size-3.5" /></button>
                </li>
              ))}
            </ul>
          )}
      </section>
    </div>
  );
}
