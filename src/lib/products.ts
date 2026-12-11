import seed from "./catalog-seed.json";
import { resolveImageUrl } from "./images";
import { formatRupees } from "./money";
import type { Category, Product, ProductStatus, Tone } from "./types";

/* Converting database rows to Product, plus the built-in demo catalogue. */

export interface ProductRow {
  id: string;
  slug: string;
  name: string;
  category: Category;
  status: ProductStatus;
  tag: string;
  tone: Tone;
  note: string;
  description: string;
  size_label: string;
  pack_count?: number | null;
  price_paise: number;
  compare_at_paise: number | null;
  stock: number;
  rating: number | string | null;
  ingredients: string;
  facts: unknown;
  launch_at: string | null;
  sort_order: number;
  product_images?: { path: string; alt: string; position: number }[] | null;
}

export const PRODUCT_SELECT =
  "id, slug, name, category, status, tag, tone, note, description, size_label, pack_count, price_paise, compare_at_paise, stock, rating, ingredients, facts, launch_at, sort_order, product_images(path, alt, position)";

function parseFacts(raw: unknown): [string, string][] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((f): f is [unknown, unknown] => Array.isArray(f) && f.length === 2)
    .map(([k, v]) => [String(k), String(v)] as [string, string]);
}

export function mapProductRow(row: ProductRow, supabaseUrl: string): Product {
  const images = [...(row.product_images ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((img) => ({ url: resolveImageUrl(img.path, supabaseUrl) ?? "", alt: img.alt || row.name }))
    .filter((img) => img.url);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    status: row.status,
    tag: row.tag ?? "",
    tone: row.tone,
    note: row.note ?? "",
    description: row.description ?? "",
    sizeLabel: row.size_label ?? "",
    packCount: row.pack_count ?? 1,
    pricePaise: row.price_paise,
    compareAtPaise: row.compare_at_paise,
    stock: row.stock,
    rating: row.rating === null || row.rating === undefined ? null : Number(row.rating),
    ingredients: row.ingredients ?? "",
    facts: parseFacts(row.facts),
    images,
    launchAt: row.launch_at,
    sortOrder: row.sort_order ?? 0,
  };
}

/** Catalogue used when Supabase isn't configured yet (ids are the slugs) */
export function demoCatalog(): Product[] {
  return (seed as unknown as Omit<Product, "id">[]).map((p) => ({ ...p, id: p.slug }) as Product);
}

export function sortProducts(products: Product[]): Product[] {
  const order: Category[] = ["edamame", "chips", "puffs", "makhana", "box", "creamy", "crunchy", "flavoured"];
  return [...products].sort(
    (a, b) => order.indexOf(a.category) - order.indexOf(b.category) || a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );
}

export const CATEGORY_LABEL: Record<Category, string> = {
  edamame: "Roasted edamame",
  chips: "Veggie chips",
  puffs: "Millet puffs",
  makhana: "Makhana",
  box: "Combos",
  creamy: "Creamy peanut butter",
  crunchy: "Crunchy peanut butter",
  flavoured: "Flavoured peanut butter",
};

export const TONE_LABEL: Record<Tone, string> = {
  green: "Lime (edamame)",
  sage: "Sage (spinach)",
  blue: "Blue (jowar)",
  mustard: "Sun yellow (combos)",
  rose: "Rose (old range)",
};

export const STATUS_LABEL: Record<ProductStatus, string> = {
  draft: "Draft",
  waitlist: "Coming soon",
  live: "Live",
  archived: "Archived",
};

export function isSnack(category: Category): boolean {
  return category === "edamame" || category === "chips" || category === "puffs" || category === "makhana";
}

export function isBuyable(p: Product): boolean {
  return p.status === "live" && p.stock > 0;
}

/** One listing on the site: a flavour with its Pack of 2 / 3 / 4 options, or a single combo */
export interface ProductFamily {
  key: string;
  /** The option a listing opens on: the smallest pack that can be bought */
  lead: Product;
  /** Fewest packs first */
  options: Product[];
}

/** Snack options with the same category, name and flavour tag are one family; combos stand alone */
export function groupFamilies(products: Product[]): ProductFamily[] {
  const groups = new Map<string, Product[]>();
  for (const p of products) {
    const key = isSnack(p.category) ? [p.category, p.name, p.tag].map((s) => s.trim().toLowerCase()).join("|") : p.id;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  return [...groups].map(([key, list]) => {
    const options = [...list].sort((a, b) => a.packCount - b.packCount || a.sortOrder - b.sortOrder);
    const lead = options.find(isBuyable) ?? options.find((p) => p.status === "live") ?? options[0];
    return { key, lead, options };
  });
}

/** "pack of 2" for a snack option, "2 packs" for a combo: what the price buys */
export function packLabel(p: Product): string {
  if (p.packCount <= 1) return p.sizeLabel;
  return p.category === "box" ? `${p.packCount} packs` : `pack of ${p.packCount}`;
}

/** Price of one 100g pack inside an option, to the nearest rupee */
export function perPackPaise(p: Product): number {
  return Math.round(p.pricePaise / Math.max(p.packCount, 1) / 100) * 100;
}

/** The line under a price: "for pack of 2 · ₹225 per pack" */
export function priceNote(p: Product): string {
  return p.packCount > 1 ? `for ${packLabel(p)} · ${formatRupees(perPackPaise(p))} per pack` : p.sizeLabel;
}
