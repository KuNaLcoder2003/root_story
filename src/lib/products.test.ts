import { describe, expect, it } from "vitest";
import { COMBO_CONTENTS, flavourSlug } from "@/components/landing/content";
import { demoCatalog, groupFamilies, isSnack, mapProductRow, perPackPaise, sortProducts, type ProductRow } from "./products";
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
    }
    const live = all.filter((p) => p.status === "live");
    for (const p of live) expect(p.images.length).toBeGreaterThan(0);
    expect(live.filter((p) => p.category === "box")).toHaveLength(4);
    // No single packs: every snack option holds two or more
    for (const p of live.filter((x) => x.category !== "box")) expect(p.packCount).toBeGreaterThanOrEqual(2);
    // Front and back of every snack pack, for the flip on cards and product pages
    for (const p of live.filter((x) => x.category !== "box")) expect(p.images).toHaveLength(2);
    // The upcoming range waits on the Coming soon section
    expect(all.filter((p) => p.status === "waitlist").map((p) => p.slug)).toEqual([
      "cheesy-makhana", "pudina-makhana", "peri-pudina-makhana", "vegetable-chips", "peanut-butter",
    ]);
  });

  it("groups pack options into one listing per flavour, and knows what's in every combo", () => {
    const families = groupFamilies(demoCatalog().filter((p) => p.status === "live"));
    const snacks = families.filter((f) => isSnack(f.lead.category));
    expect(snacks.map((f) => f.lead.slug)).toEqual(["edamame-beans-masala", "spinach-chips-leaf-on-fire", "jowar-puffs-desi-poppers"]);
    for (const f of snacks) {
      expect(f.options.map((o) => o.packCount)).toEqual([2, 3, 4]);
      expect(f.options.every((o) => flavourSlug(o.slug) === f.lead.slug)).toBe(true);
    }
    const combos = families.filter((f) => f.lead.category === "box").map((f) => f.lead);
    expect(combos.map((c) => c.slug).sort()).toEqual(Object.keys(COMBO_CONTENTS).sort());
    for (const c of combos) {
      expect(COMBO_CONTENTS[c.slug].every((slug) => snacks.some((f) => f.lead.slug === slug))).toBe(true);
      expect(c.packCount).toBe(COMBO_CONTENTS[c.slug].length);
    }
  });

  it("works out the price of one pack inside an option", () => {
    const four = demoCatalog().find((p) => p.slug === "jowar-puffs-desi-poppers-pack-of-4")!;
    expect(four.pricePaise).toBe(54900);
    expect(perPackPaise(four)).toBe(13700);
  });

  it("sorts snacks, then combos, then the old peanut-butter range", () => {
    const demo = demoCatalog().filter((p) => p.status === "live");
    const legacy = { ...demo[0], id: "old", slug: "old", category: "creamy" as const };
    const cats = sortProducts([legacy, ...demo]).map((p) => p.category);
    expect(cats[0]).toBe("edamame");
    expect(cats.indexOf("puffs")).toBeLessThan(cats.indexOf("box"));
    expect(cats.indexOf("creamy")).toBe(cats.length - 1);
  });
});
