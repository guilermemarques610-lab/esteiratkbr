import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getCatalogItem } from "@/data/products";

export interface CartItem {
  id: string;
  title: string;
  image: string;
  price: number;
  originalPrice: number;
  quantity: number;
}

interface CartContextValue {
  /** Itens do pedido em andamento (compra direta quando existir, senão o carrinho). */
  items: CartItem[];
  count: number;
  subtotal: number;
  /** Itens que estão realmente no carrinho (usado na página do carrinho e no ícone). */
  cartItems: CartItem[];
  cartCount: number;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  retainItems: (ids: string[]) => void;
  clear: () => void;
  /** "Comprar agora": leva o produto direto ao checkout sem colocar no carrinho. */
  startDirectPurchase: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  /** Encerra a compra direta (ao abrir o carrinho, por exemplo). */
  endDirectPurchase: () => void;
}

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
            quantity: Math.max(1, Math.min(99, Math.round(Number(entry.quantity) || 1))) }];
        });
      } catch {
        return null;
      }
    };
    const cart = read(window.localStorage, STORAGE_KEY);
    if (cart) setItems(cart);
    const dir = read(window.sessionStorage, DIRECT_KEY);
    if (dir) setDirect(dir);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* Keep the in-memory cart when storage is blocked. */ }
  }, [items, loaded]);

  useEffect(() => {
    if (!loaded) return;
    try { window.sessionStorage.setItem(DIRECT_KEY, JSON.stringify(direct)); } catch { /* Keep the in-memory purchase when storage is blocked. */ }
  }, [direct, loaded]);

  const directMode = direct.length > 0;
  const setActive = directMode ? setDirect : setItems;

  const addItem = useCallback(
    (item: Omit<CartItem, "quantity">, quantity = 1) => {
      setItems((prev) => {
        const existing = prev.find((i) => i.id === item.id);
        if (existing) {
          return prev.map((i) =>
            i.id === item.id ? { ...i, quantity: i.quantity + quantity } : i,
          );
        }
        return [...prev, { ...item, quantity }];
      });
    },
    [],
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
          : prev.map((i) => (i.id === id ? { ...i, quantity } : i)),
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
      setDirect([{ ...item, quantity }]);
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
      items: active,
      count,
      subtotal,
      cartItems: items,
      cartCount,
      addItem,
      removeItem,
      setQuantity,
      retainItems,
      clear,
      startDirectPurchase,
      endDirectPurchase,
    };
  }, [
    direct,
    directMode,
    items,
    addItem,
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
