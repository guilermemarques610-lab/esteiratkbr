import { useSyncExternalStore } from "react";
import { products, type Product } from "@/data/products";
import type { StoreContent } from "@/lib/store-editor-content";

/**
 * The private catalog editor renders the REAL storefront routes inside an iframe
 * named EDITOR_PREVIEW_NAME. Inside that frame only, draft data is applied to the
 * in-memory catalog of that frame, network side effects are blocked and the cart
 * uses separate storage keys. The published store never enters this mode.
 */
export const EDITOR_PREVIEW_NAME = "store-editor-preview";
export const EDITOR_MSG = "store-editor";

export function isEditorPreview(): boolean {
  if (typeof window === "undefined") return false;
  try { return window.name === EDITOR_PREVIEW_NAME && window.parent !== window; } catch { return false; }
}

let version = 0;
let logoOverride: string | null = null;
const listeners = new Set<() => void>();
const bump = () => { version += 1; listeners.forEach((fn) => fn()); };
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

/** Re-renders a real store component when the editor sends new draft data. Always 0 outside the preview. */
export function useEditorPreviewVersion() {
  return useSyncExternalStore(subscribe, () => version, () => 0);
}
export const previewLogo = () => logoOverride;

let originals: Map<string, Product> | null = null;
let originalOrder: Product[] = [];

function applyDraft(content: StoreContent) {
  if (!originals) {
    originals = new Map(products.map((item) => [item.id, structuredClone(item)]));
    originalOrder = [...products];
  }
  const template = originalOrder[0];
  const next: Product[] = [];
  for (const edit of content.products) {
    const base = originals.get(edit.id);
    const target = originalOrder.find((item) => item.id === edit.id)
      ?? (template ? (structuredClone(template) as Product) : null);
    if (!target) continue;
    const fresh = structuredClone(base ?? { ...template!, reviews: [], creatorVideos: [], reviewsTotal: 0 });
    const paragraphs = edit.description.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    Object.assign(target, fresh, {
      id: edit.id,
      title: edit.title,
      images: edit.images.length ? edit.images : fresh.images,
      description: paragraphs.length ? paragraphs : fresh.description,
      price: edit.price,
      originalPrice: edit.originalPrice,
      discountPercent: edit.discountPercent,
      category: edit.category || fresh.category,
      differentials: edit.features,
      specs: edit.specs,
      rating: edit.rating,
      reviewsTotal: edit.reviewsTotal,
      couponText: edit.tags[0] ?? fresh.couponText,
      bonusText: edit.tags[1] ?? fresh.bonusText,
      variations: edit.variations.length ? edit.variations : fresh.variations,
      store: { ...fresh.store, name: content.store.name || fresh.store.name },
    });
    if (edit.visible) next.push(target);
  }
  products.splice(0, products.length, ...next);
  logoOverride = content.store.logoUrl || null;
  bump();
}

let installed = false;
let editMode = true;

/** Installs isolation guards and the message bridge. No-op outside the editor iframe. */
export function installEditorPreview(navigate: (to: string, search?: Record<string, string>) => void) {
  if (installed || !isEditorPreview()) return;
  installed = true;
  const origin = window.location.origin;

  // Isolation: no server functions, purchases, analytics or third-party calls from the preview.
  const realFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, origin);
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    if (url.pathname.includes("_serverFn") || url.origin !== origin && method !== "GET") {
      return Promise.reject(new TypeError("Bloqueado na prévia do editor"));
    }
    return realFetch(input, init);
  };
  if (navigator.sendBeacon) navigator.sendBeacon = () => true;

  const style = document.createElement("style");
  style.textContent = `body.editor-edit [data-editor-field]{cursor:pointer;outline:1px dashed transparent;outline-offset:2px}
body.editor-edit [data-editor-field]:hover{outline-color:var(--brand)}
#editor-pencil{position:fixed;z-index:2147483647;display:none;width:28px;height:28px;border-radius:9999px;border:0;background:var(--brand);color:var(--brand-foreground);box-shadow:0 2px 8px rgb(0 0 0/.25);cursor:pointer;align-items:center;justify-content:center}`;
  document.head.appendChild(style);
  const pencil = document.createElement("button");
  pencil.id = "editor-pencil";
  pencil.type = "button";
  pencil.setAttribute("aria-label", "Editar");
  pencil.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  document.body.appendChild(pencil);
  let hovered: HTMLElement | null = null;
  const send = (payload: Record<string, unknown>) => window.parent.postMessage({ source: EDITOR_MSG, ...payload }, origin);
  const openEditor = (el: HTMLElement) => send({ type: "edit", field: el.dataset["editorField"], productId: el.dataset["editorProduct"] });

  document.addEventListener("mouseover", (event) => {
    if (!editMode) return;
    const el = (event.target as HTMLElement | null)?.closest?.("[data-editor-field]") as HTMLElement | null;
    if (!el) return;
    hovered = el;
    const rect = el.getBoundingClientRect();
    pencil.style.display = "flex";
    pencil.style.top = `${Math.max(4, rect.top + 4)}px`;
    pencil.style.left = `${Math.min(window.innerWidth - 32, rect.right - 32)}px`;
    pencil.setAttribute("aria-label", `Editar ${el.dataset["editorLabel"] ?? ""}`.trim());
  });
  pencil.addEventListener("click", (event) => { event.preventDefault(); if (hovered) openEditor(hovered); });
  window.addEventListener("scroll", () => { pencil.style.display = "none"; }, { passive: true });

  window.addEventListener("message", (event) => {
    if (event.origin !== origin || event.source !== window.parent) return;
    const data = event.data as { source?: string; type?: string; content?: StoreContent; to?: string; search?: Record<string, string>; editMode?: boolean };
    if (data?.source !== EDITOR_MSG) return;
    if (data.type === "content" && data.content) applyDraft(data.content);
    if (data.type === "navigate" && data.to) navigate(data.to, data.search);
    if (data.type === "edit-mode") {
      editMode = !!data.editMode;
      document.body.classList.toggle("editor-edit", editMode);
      if (!editMode) pencil.style.display = "none";
    }
  });
  document.body.classList.add("editor-edit");
  send({ type: "ready" });
}

/** Cart storage keys used inside the preview so the demo cart never touches a real cart. */
export const previewStorageKey = (key: string) => (isEditorPreview() ? `editor-preview:${key}` : key);
