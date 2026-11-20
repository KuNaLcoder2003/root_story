import { MAX_LINES, MAX_QTY_PER_LINE } from "./pricing";
import type { Category, Product, Tone } from "./types";

/* The jhola (cart). Pure functions so they can be tested and reused.
   Lines hold a snapshot for display; the server re-prices at checkout. */

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  sizeLabel: string;
  unitPricePaise: number;
  category: Category;
  tone: Tone;
  image: string | null;
  quantity: number;
}

export type CartState = CartLine[];

export function lineFromProduct(p: Product, quantity = 1): CartLine {
  return {
    productId: p.id,
    slug: p.slug,
    name: p.name,
    sizeLabel: p.sizeLabel,
    unitPricePaise: p.pricePaise,
    category: p.category,
    tone: p.tone,
    image: p.images[0]?.url ?? null,
    quantity: clampQty(quantity),
  };
}

export function clampQty(q: number): number {
  if (!Number.isFinite(q)) return 1;
  return Math.min(Math.max(Math.floor(q), 0), MAX_QTY_PER_LINE);
}

export function addLine(state: CartState, line: CartLine): CartState {
  const existing = state.find((l) => l.productId === line.productId);
  if (existing) {
    return state.map((l) =>
      l.productId === line.productId ? { ...line, quantity: clampQty(l.quantity + line.quantity) } : l,
    );
  }
  if (state.length >= MAX_LINES) return state;
  return [...state, { ...line, quantity: clampQty(line.quantity) || 1 }];
}

export function setQuantity(state: CartState, productId: string, quantity: number): CartState {
  const q = clampQty(quantity);
  if (q === 0) return state.filter((l) => l.productId !== productId);
  return state.map((l) => (l.productId === productId ? { ...l, quantity: q } : l));
}

export function removeLine(state: CartState, productId: string): CartState {
  return state.filter((l) => l.productId !== productId);
}

export function itemCount(state: CartState): number {
  return state.reduce((n, l) => n + l.quantity, 0);
}

/** Refresh snapshots from current products; drop ones no longer for sale */
export function reconcile(state: CartState, current: Product[]): { cart: CartState; changed: string[] } {
  const byId = new Map(current.map((p) => [p.id, p]));
  const changed: string[] = [];
  const cart: CartState = [];
  for (const line of state) {
    const p = byId.get(line.productId);
    if (!p || p.status !== "live") {
      changed.push(`${line.name} is no longer available and was removed`);
      continue;
    }
    if (p.pricePaise !== line.unitPricePaise) changed.push(`${p.name} price changed`);
    let quantity = line.quantity;
    if (p.stock < quantity) {
      quantity = Math.max(p.stock, 0);
      if (quantity === 0) {
        changed.push(`${p.name} is out of stock and was removed`);
        continue;
      }
      changed.push(`Only ${quantity} of ${p.name} left, quantity updated`);
    }
    cart.push({ ...lineFromProduct(p, quantity) });
  }
  return { cart, changed };
}

/** Safely read a cart saved in localStorage (anything malformed is dropped) */
export function parseStoredCart(raw: string | null): CartState {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter(
        (l): l is CartLine =>
          typeof l === "object" &&
          l !== null &&
          typeof (l as CartLine).productId === "string" &&
          typeof (l as CartLine).name === "string" &&
          Number.isInteger((l as CartLine).unitPricePaise) &&
          Number.isInteger((l as CartLine).quantity),
      )
      .map((l) => ({ ...l, quantity: clampQty(l.quantity) }))
      .filter((l) => l.quantity > 0)
      .slice(0, MAX_LINES);
  } catch {
    return [];
  }
}
