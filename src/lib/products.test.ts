import { describe, expect, it } from "vitest";
import { demoCatalog, mapProductRow, sortProducts, type ProductRow } from "./products";
import { productSchema } from "./validation";

describe("products", () => {
  it("maps database rows, ordering images and resolving storage paths", () => {
    const row: ProductRow = {
      id: "p1", slug: "x", name: "X", category: "chips", status: "live", tag: "", tone: "green", note: "", description: "",
      size_label: "45g", price_paise: 4900, compare_at_paise: null, stock: 3, rating: "4.5", ingredients: "",
      facts: [["A", "B"], "junk", ["only-one"]], launch_at: null, sort_order: 0,
      product_images: [
        { path: "p1/b.webp", alt: "", position: 1 },
        { path: "/images/a.svg", alt: "front", position: 0 },
      ],
    };
    const p = mapProductRow(row, "https://abc.supabase.co");
    expect(p.rating).toBe(4.5);
    expect(p.facts).toEqual([["A", "B"]]);
    expect(p.images[0]).toEqual({ url: "/images/a.svg", alt: "front" });
    expect(p.images[1].url).toContain("/storage/v1/object/public/product-images/p1/b.webp");
    expect(p.images[1].alt).toBe("X");
  });

  it("ships a valid, consistent demo catalogue (also the database seed)", () => {
    const all = demoCatalog();
    expect(new Set(all.map((p) => p.slug)).size).toBe(all.length);
    for (const p of all) {
      const parsed = productSchema.safeParse({ ...p, pricePaise: p.pricePaise / 100, compareAtPaise: p.compareAtPaise ? p.compareAtPaise / 100 : "", rating: p.rating ?? "", launchAt: p.launchAt ?? undefined });
      expect(parsed.success, `${p.slug}: ${!parsed.success && parsed.error.issues[0].message}`).toBe(true);
      expect(p.images.length).toBeGreaterThan(0);
    }
    expect(all.some((p) => p.status === "waitlist")).toBe(true);
    expect(all.filter((p) => p.category === "box")).toHaveLength(1);
  });

  it("sorts peanut butter, then snacks, then boxes", () => {
    const cats = sortProducts(demoCatalog()).map((p) => p.category);
    expect(cats.indexOf("box")).toBe(cats.length - 1);
    expect(cats.indexOf("creamy")).toBe(0);
  });
});
