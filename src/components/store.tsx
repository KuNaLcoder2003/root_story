"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { addLine, itemCount, lineFromProduct, parseStoredCart, reconcile, setQuantity, type CartLine, type CartState } from "@/lib/cart";
import { computeTotals, type ShippingRules, type Totals } from "@/lib/pricing";
import type { Category, Product } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Page-wide client state: the jhola (cart), drawer, toast, and the    */
/* landing page's active shop tab.                                     */
/* ------------------------------------------------------------------ */

interface Toast {
  key: number;
  text: string;
  tone?: "ok" | "warn";
}

interface Store {
  lines: CartLine[];
  count: number;
  totals: Totals;
  shippingRules: ShippingRules;
  ready: boolean;
  add: (product: Product, quantity?: number) => void;
  setQty: (productId: string, qty: number) => void;
  clear: () => void;
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;

  tab: Category;
  setTab: (c: Category) => void;
  highlight: string | null;
  /** Show a product in the landing-page shop (navigates home if needed) */
  showProduct: (p: { slug: string; category: Category }) => void;

  toast: Toast | null;
  notify: (text: string, tone?: Toast["tone"]) => void;
}

const StoreContext = createContext<Store | null>(null);
const STORAGE_KEY = "rs-jhola-v2";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function StoreProvider({
  children,
  shippingRules,
  initialTab = "creamy",
}: {
  children: ReactNode;
  shippingRules: ShippingRules;
  initialTab?: Category;
}) {
  const router = useRouter();
  const [lines, setLines] = useState<CartState>([]);
  const [ready, setReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [tab, setTab] = useState<Category>(initialTab);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const highlightTimer = useRef<number | undefined>(undefined);

  const notify = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    window.clearTimeout(toastTimer.current);
    setToast({ key: Date.now(), text, tone });
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Load the saved jhola, then refresh prices/stock from the server
  useEffect(() => {
    let saved: CartState = [];
    try {
      saved = parseStoredCart(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      /* storage blocked */
    }
    setLines(saved);
    setReady(true);
    if (saved.length === 0) return;

    const ctrl = new AbortController();
    fetch("/api/cart/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: saved.map((l) => l.productId) }),
      signal: ctrl.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { products: Product[] } | null) => {
        if (!data) return;
        const { cart, changed } = reconcile(saved, data.products);
        setLines(cart);
        if (changed.length) notify(changed[0] + (changed.length > 1 ? ` (+${changed.length - 1} more)` : ""), "warn");
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [notify]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* private mode: the jhola still works for this visit */
    }
  }, [lines, ready]);

  const add = useCallback(
    (product: Product, quantity = 1) => {
      if (product.status !== "live") return;
      setLines((l) => addLine(l, lineFromProduct(product, quantity)));
      notify(`${product.name} is in your jhola`);
    },
    [notify],
  );

  const setQty = useCallback((productId: string, qty: number) => setLines((l) => setQuantity(l, productId, qty)), []);
  const clear = useCallback(() => setLines([]), []);

  const showProduct = useCallback(
    (p: { slug: string; category: Category }) => {
      if (p.category === "box") {
        if (window.location.pathname === "/") {
          document.getElementById("box")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
        } else router.push("/#box");
        return;
      }
      if (window.location.pathname !== "/") {
        router.push(`/?tab=${p.category}&p=${p.slug}#shop`);
        return;
      }
      setTab(p.category);
      setHighlight(p.slug);
      window.clearTimeout(highlightTimer.current);
      highlightTimer.current = window.setTimeout(() => setHighlight(null), 2600);
      document.getElementById("shop")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
    },
    [router],
  );

  useEffect(
    () => () => {
      window.clearTimeout(toastTimer.current);
      window.clearTimeout(highlightTimer.current);
    },
    [],
  );

  const totals = useMemo(
    () => computeTotals(lines.map((l) => ({ unitPricePaise: l.unitPricePaise, quantity: l.quantity, category: l.category })), shippingRules),
    [lines, shippingRules],
  );

  const value: Store = {
    lines,
    count: itemCount(lines),
    totals,
    shippingRules,
    ready,
    add,
    setQty,
    clear,
    cartOpen,
    openCart: () => setCartOpen(true),
    closeCart: () => setCartOpen(false),
    tab,
    setTab,
    highlight,
    showProduct,
    toast,
    notify,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error("useStore must be used inside <StoreProvider>");
  return s;
}

/** Locks page scroll while an overlay (menu, jhola) is open */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = prev;
    };
  }, [locked]);
}
