import seed from "./catalog-seed.json";
import { resolveImageUrl } from "./images";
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
  "id, slug, name, category, status, tag, tone, note, description, size_label, price_paise, compare_at_paise, stock, rating, ingredients, facts, launch_at, sort_order, product_images(path, alt, position)";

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
  const order: Category[] = ["edamame", "chips", "puffs", "box", "creamy", "crunchy", "flavoured"];
  return [...products].sort(
    (a, b) => order.indexOf(a.category) - order.indexOf(b.category) || a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );
}

export const CATEGORY_LABEL: Record<Category, string> = {
  edamame: "Roasted edamame",
  chips: "Veggie chips",
  puffs: "Millet puffs",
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
  return category === "edamame" || category === "chips" || category === "puffs";
}
