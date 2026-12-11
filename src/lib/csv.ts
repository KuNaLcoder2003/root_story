import { productSchema, type ProductInput } from "./validation";
import { slugify } from "./slug";

/* CSV import for the admin panel. Handles quotes, commas and line breaks
   inside quoted cells, and both \n and \r\n line endings. */

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export const CSV_COLUMNS = [
  "name", "slug", "category", "status", "price", "size", "packs", "stock", "tag", "tone",
  "note", "description", "ingredients", "facts", "image_url", "launch_at",
] as const;

export const CSV_TEMPLATE =
  CSV_COLUMNS.join(",") +
  "\n" +
  'Jowar Puffs,,puffs,waitlist,399,Pack of 2 · 200g,2,0,Desi Poppers,blue,"Popped jowar millet with tandoori spices.",,"Jowar flour, rice bran oil, iodised salt, tandoori powder.","Fibre per 100g: 12.6g; Palm oil: None",https://example.com/jowar-puffs.jpg,2027-02-01\n';

export interface ImportRow {
  line: number;
  product: ProductInput;
  imageUrl: string | null;
}

export interface ImportResult {
  rows: ImportRow[];
  errors: { line: number; message: string }[];
}

/** "Palm oil: None; Made in: Jaipur" → [["Palm oil","None"],["Made in","Jaipur"]] */
function parseFacts(cell: string): [string, string][] {
  return cell
    .split(";")
    .map((pair) => pair.split(":").map((s) => s.trim()))
    .filter((p) => p.length >= 2 && p[0] && p[1])
    .map((p) => [p[0], p.slice(1).join(":").trim()] as [string, string]);
}

export function parseProductCsv(text: string, defaultStatus: ProductInput["status"] = "draft"): ImportResult {
  const table = parseCsv(text);
  const errors: ImportResult["errors"] = [];
  const rows: ImportRow[] = [];
  if (table.length < 2) {
    return { rows, errors: [{ line: 1, message: "Add a header row and at least one product" }] };
  }

  const header = table[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  for (const required of ["name", "category", "price"]) {
    if (!header.includes(required)) errors.push({ line: 1, message: `Missing column "${required}"` });
  }
  if (errors.length) return { rows, errors };

  const seen = new Set<string>();
  table.slice(1).forEach((cells, i) => {
    const line = i + 2;
    const get = (col: string) => (cells[header.indexOf(col)] ?? "").trim();
    const name = get("name");
    const imageUrl = get("image_url");
    const parsed = productSchema.safeParse({
      name,
      slug: get("slug") || slugify(name),
      category: get("category").toLowerCase(),
      status: (get("status") || defaultStatus).toLowerCase(),
      pricePaise: get("price").replace(/[₹,\s]/g, ""),
      sizeLabel: get("size"),
      packCount: get("packs") || undefined,
      stock: get("stock") || "0",
      tag: get("tag"),
      tone: get("tone").toLowerCase() || "green",
      note: get("note"),
      description: get("description"),
      ingredients: get("ingredients"),
      facts: parseFacts(get("facts")),
      launchAt: get("launch_at") || undefined,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      errors.push({ line, message: `${issue.path.join(".") || "row"}: ${issue.message}` });
      return;
    }
    if (seen.has(parsed.data.slug)) {
      errors.push({ line, message: `Duplicate slug "${parsed.data.slug}" in this file` });
      return;
    }
    if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
      errors.push({ line, message: "image_url must start with http:// or https://" });
      return;
    }
    seen.add(parsed.data.slug);
    rows.push({ line, product: parsed.data, imageUrl: imageUrl || null });
  });

  return { rows, errors };
}
