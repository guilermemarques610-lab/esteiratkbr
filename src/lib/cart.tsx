import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getCatalogItem, product as defaultProduct } from "@/data/products";
import { fetchImportedProducts } from "./imported-catalog";
import { normalizeQuantity } from "./quantity";

export interface CartItem {
  id: string;
  title: string;
  image: string;
  price: number;
  originalPrice: number;
  quantity: number;
}

interface CartContextValue {
  loaded: boolean;
  /** Itens do pedido em andamento (compra direta quando existir, senão o carrinho). */
  items: CartItem[];
  count: number;
  subtotal: number;
  /** Itens que estão realmente no carrinho (usado na página do carrinho e no ícone). */
  cartItems: CartItem[];
  cartCount: number;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  /** Adiciona um order bump à compra ativa, inclusive no fluxo de compra direta. */
  addOrderItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  retainItems: (ids: string[]) => void;
  clear: () => void;
  /** "Comprar agora": leva o produto direto ao checkout sem colocar no carrinho. */
  startDirectPurchase: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  /** Encerra a compra direta (ao abrir o carrinho, por exemplo). */
  endDirectPurchase: () => void;
}

import { isEditorPreview, previewStorageKey } from "@/lib/editor-preview";
const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "store-cart-catalog-v2";
const DIRECT_KEY = "store-direct-catalog-v2";

export function CartProvider({ children }: { children: ReactNode }) {
  // Start empty on both server and client so hydration always matches;
  // the stored cart is loaded right after mount.
  const [items, setItems] = useState<CartItem[]>([]);
  const [direct, setDirect] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    const hydrate = async () => {
      // Produtos importados precisam estar registrados antes de normalizar o carrinho salvo.
      if (!isEditorPreview()) {
        try { await fetchImportedProducts(defaultProduct); } catch { /* O catálogo fixo continua disponível. */ }
      }
      if (!alive) return;
      const read = (storage: Storage, key: string) => {
        try {
          const raw = storage.getItem(key);
          if (!raw) return null;
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) return null;
          return parsed.flatMap((entry) => {
            const canonical = getCatalogItem(entry?.id);
            if (!canonical) return [];
            return [{ id: canonical.id, title: canonical.title, image: canonical.image,
              price: canonical.price, originalPrice: canonical.originalPrice,
              quantity: normalizeQuantity(Number(entry.quantity)) }];
          });
        } catch {
          return null;
        }
      };
      let cart: CartItem[] | null = null;
      let dir: CartItem[] | null = null;
      try { cart = read(window.localStorage, previewStorageKey(STORAGE_KEY)); } catch { /* Storage access itself may be blocked. */ }
      try { dir = read(window.sessionStorage, previewStorageKey(DIRECT_KEY)); } catch { /* Keep purchase usable without storage. */ }
      if (cart) setItems(cart);
      if (dir) setDirect(dir);
      setLoaded(true);
    };
    void hydrate();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { window.localStorage.setItem(previewStorageKey(STORAGE_KEY), JSON.stringify(items)); } catch { /* Keep the in-memory cart when storage is blocked. */ }
  }, [items, loaded]);

  useEffect(() => {
    if (!loaded) return;
    try { window.sessionStorage.setItem(previewStorageKey(DIRECT_KEY), JSON.stringify(direct)); } catch { /* Keep the in-memory purchase when storage is blocked. */ }
  }, [direct, loaded]);

  const directMode = direct.length > 0;
  const setActive = directMode ? setDirect : setItems;

  const addItem = useCallback(
    (item: Omit<CartItem, "quantity">, quantity = 1) => {
      const canonical = getCatalogItem(item.id);
      if (!canonical) return;
      setItems((prev) => {
        const existing = prev.find((i) => i.id === item.id);
        if (existing) {
          return prev.map((i) =>
            i.id === item.id ? { ...i, quantity: normalizeQuantity(i.quantity + quantity) } : i,
          );
        }
        return [...prev, { id: canonical.id, title: canonical.title, image: canonical.image, price: canonical.price, originalPrice: canonical.originalPrice, quantity: normalizeQuantity(quantity) }];
      });
    },
    [],
  );

  const addOrderItem = useCallback(
    (item: Omit<CartItem, "quantity">, quantity = 1) => {
      const canonical = getCatalogItem(item.id);
      if (!canonical) return;
      setActive((prev) => {
        const existing = prev.find((i) => i.id === item.id);
        if (existing) {
          return prev.map((i) =>
            i.id === item.id ? { ...i, quantity: normalizeQuantity(i.quantity + quantity) } : i,
          );
        }
        return [...prev, { id: canonical.id, title: canonical.title, image: canonical.image, price: canonical.price, originalPrice: canonical.originalPrice, quantity: normalizeQuantity(quantity) }];
      });
    },
    [setActive],
  );

  const removeItem = useCallback(
    (id: string) => setActive((prev) => prev.filter((i) => i.id !== id)),
    [setActive],
  );

  const setQuantity = useCallback(
    (id: string, quantity: number) => {
      setActive((prev) =>
        quantity <= 0
          ? prev.filter((i) => i.id !== id)
          : prev.map((i) => (i.id === id ? { ...i, quantity: normalizeQuantity(quantity) } : i)),
      );
    },
    [setActive],
  );

  const clear = useCallback(() => {
    setDirect([]);
    setItems([]);
  }, []);

  const retainItems = useCallback((ids: string[]) => {
    const keep = new Set(ids);
    setItems((prev) => prev.filter((item) => keep.has(item.id)));
  }, []);

  const startDirectPurchase = useCallback(
    (item: Omit<CartItem, "quantity">, quantity = 1) => {
      const canonical = getCatalogItem(item.id);
      if (!canonical) return;
      setDirect([{ id: canonical.id, title: canonical.title, image: canonical.image, price: canonical.price, originalPrice: canonical.originalPrice, quantity: normalizeQuantity(quantity) }]);
    },
    [],
  );

  const endDirectPurchase = useCallback(() => setDirect([]), []);

  const value = useMemo<CartContextValue>(() => {
    const active = directMode ? direct : items;
    const count = active.reduce((acc, i) => acc + i.quantity, 0);
    const subtotal = active.reduce((acc, i) => acc + i.price * i.quantity, 0);
    const cartCount = items.reduce((acc, i) => acc + i.quantity, 0);
    return {
      loaded,
      items: active,
      count,
      subtotal,
      cartItems: items,
      cartCount,
      addItem,
      addOrderItem,
      removeItem,
      setQuantity,
      retainItems,
      clear,
      startDirectPurchase,
      endDirectPurchase,
    };
  }, [
    loaded,
    direct,
    directMode,
    items,
    addItem,
    addOrderItem,
    removeItem,
    setQuantity,
    retainItems,
    clear,
    startDirectPurchase,
    endDirectPurchase,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
