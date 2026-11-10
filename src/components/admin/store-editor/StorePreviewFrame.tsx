import { useEffect, useRef, useState } from "react";
import { EDITOR_MSG, EDITOR_PREVIEW_NAME } from "@/lib/editor-preview";
import type { StoreContent } from "@/lib/store-editor-content";

export type EditorTab = "loja" | "produtos" | "pagina" | "carrinho" | "checkout";
export interface EditorTarget { tab: EditorTab; fieldId: string; productId?: string; label: string }

interface Props {
  content: StoreContent;
  tab: EditorTab;
  selectedProductId: string;
  editMode: boolean;
  device: "desktop" | "mobile";
  onEdit: (target: EditorTarget) => void;
}

const FIELD_TABS: Record<string, EditorTab> = {
  "store-name": "loja", "store-logoUrl": "loja",
  "product-title": "produtos", "product-image": "produtos", "product-price": "produtos", "product-description": "produtos",
};

function destination(tab: EditorTab, productId: string): { to: string; search?: Record<string, string> } {
  if (tab === "pagina") return { to: "/produto", search: productId ? { id: productId } : {} };
  if (tab === "carrinho") return { to: "/carrinho" };
  if (tab === "checkout") return { to: "/checkout" };
  return { to: "/loja" };
}

/** Shows the real storefront routes in an isolated frame that receives the editor draft. */
export function StorePreviewFrame({ content, tab, selectedProductId, editMode, device, onEdit }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const latest = useRef({ content, editMode, onEdit });
  latest.current = { content, editMode, onEdit };

  const post = (payload: Record<string, unknown>) =>
    frame.current?.contentWindow?.postMessage({ source: EDITOR_MSG, ...payload }, window.location.origin);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const data = event.data as { source?: string; type?: string; field?: string; productId?: string };
      if (data?.source !== EDITOR_MSG) return;
      if (data.type === "ready") {
        setReady(true);
        post({ type: "content", content: latest.current.content });
        post({ type: "edit-mode", editMode: latest.current.editMode });
      }
      if (data.type === "edit" && data.field) {
        const targetTab = FIELD_TABS[data.field] ?? "loja";
        latest.current.onEdit({ tab: targetTab, fieldId: data.field, label: data.field, ...(data.productId ? { productId: data.productId } : {}) });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => { if (ready) post({ type: "content", content }); }, [content, ready]);
  useEffect(() => { if (ready) post({ type: "edit-mode", editMode }); }, [editMode, ready]);
  useEffect(() => { if (ready) post({ type: "navigate", ...destination(tab, selectedProductId) }); }, [tab, selectedProductId, ready]);

  return (
    <div className="flex justify-center bg-muted/40 p-2">
      <iframe
        ref={frame}
        name={EDITOR_PREVIEW_NAME}
        src="/loja"
        title="Pré-visualização da loja original"
        className="h-[calc(100vh-170px)] min-h-[640px] rounded-md border border-border bg-background"
        style={{ width: device === "mobile" ? 390 : "100%" }}
      />
    </div>
  );
}
