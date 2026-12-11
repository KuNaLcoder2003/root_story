import { isBuyable } from "./products";
import type { Product } from "./types";

/* Build-your-own-box pricing. A box holds any mix of flavours and is sold as
   the cheapest set of the shop's own pack options and combos that holds
   exactly that mix, so every rupee charged is a price set in /admin. */

/** A product a box can be made from, and how many packs of each flavour it holds */
export interface BoxPart {
  product: Product;
  holds: number[];
}

export interface BoxSplit {
  items: { product: Product; quantity: number }[];
  totalPaise: number;
}

/**
 * The parts on sale for a box: each flavour's pack options, plus combos whose
 * flavours are all on sale. `contents` lists each combo's flavours by key.
 */
export function boxParts(flavours: { key: string; options: Product[] }[], combos: Product[], contents: Record<string, string[]>): BoxPart[] {
  const keys = flavours.map((f) => f.key);
  const packs = flavours.flatMap((f, i) =>
    f.options.filter(isBuyable).map((product) => ({ product, holds: keys.map((_, j) => (j === i ? product.packCount : 0)) })),
  );
  const mixes = combos.filter(isBuyable).flatMap((product) => {
    const inside = contents[product.slug] ?? [];
    if (!inside.length || !inside.every((k) => keys.includes(k))) return [];
    return [{ product, holds: keys.map((k) => inside.filter((x) => x === k).length) }];
  });
  return [...packs, ...mixes];
}

/** Returns a function from packs-per-flavour to the cheapest split, or null when no set of parts holds that mix */
export function boxSplitter(parts: BoxPart[]): (counts: number[]) => BoxSplit | null {
  type Best = { cost: number; size: number; part: number } | null;
  const memo = new Map<string, Best>();

  const solve = (state: number[]): Best => {
    const first = state.findIndex((n) => n > 0);
    if (first < 0) return { cost: 0, size: 0, part: -1 };
    const key = state.join(",");
    const known = memo.get(key);
    if (known !== undefined) return known;
    let best: Best = null;
    // Some part must hold the first flavour still to fill. Trying only those
    // visits each set of parts once rather than in every order.
    for (let i = 0; i < parts.length; i++) {
      const { holds, product } = parts[i];
      if (!holds[first] || holds.some((h, f) => h > state[f])) continue;
      const rest = solve(state.map((n, f) => n - holds[f]));
      if (!rest) continue;
      const cost = rest.cost + product.pricePaise;
      const size = rest.size + 1;
      if (!best || cost < best.cost || (cost === best.cost && size < best.size)) best = { cost, size, part: i };
    }
    memo.set(key, best);
    return best;
  };

  return (counts) => {
    if (counts.every((n) => n === 0) || !solve(counts)) return null;
    const qty = new Map<number, number>();
    let state = counts;
    for (let step = solve(state); step && step.part >= 0; step = solve(state)) {
      const { part } = step;
      qty.set(part, (qty.get(part) ?? 0) + 1);
      state = state.map((n, f) => n - parts[part].holds[f]);
    }
    const items = [...qty].sort(([a], [b]) => a - b).map(([part, quantity]) => ({ product: parts[part].product, quantity }));
    return { items, totalPaise: items.reduce((sum, i) => sum + i.product.pricePaise * i.quantity, 0) };
  };
}
