import { describe, expect, it } from "vitest";
import { COMBO_CONTENTS, flavourSlug } from "@/components/landing/content";
import { boxParts, boxSplitter } from "./box";
import { demoCatalog, groupFamilies, isSnack } from "./products";

// Flavour order: edamame, spinach, jowar
const families = groupFamilies(demoCatalog().filter((p) => p.status === "live"));
const flavours = families.filter((f) => isSnack(f.lead.category)).map((f) => ({ key: flavourSlug(f.lead.slug), options: f.options }));
const combos = families.filter((f) => f.lead.category === "box").map((f) => f.lead);
const split = boxSplitter(boxParts(flavours, combos, COMBO_CONTENTS));
const names = (counts: number[]) => split(counts)?.items.map((i) => `${i.quantity}× ${i.product.slug}`);

describe("build-your-own-box pricing", () => {
  it("charges the shop's own prices for the boxes it already sells", () => {
    expect(split([1, 1, 1])?.totalPaise).toBe(50000); // Try All 3
    expect(split([1, 0, 1])?.totalPaise).toBe(42000); // Edamame + Jowar
    expect(split([0, 1, 1])?.totalPaise).toBe(39900); // Jowar + Spinach
    expect(split([4, 0, 0])?.totalPaise).toBe(64900); // Pack of 4 Edamame
  });

  it("splits any bigger mix into packs and combos at the lowest total", () => {
    expect(names([7, 0, 0])).toEqual(["1× edamame-beans-masala-pack-of-3", "1× edamame-beans-masala-pack-of-4"]);
    expect(split([7, 0, 0])?.totalPaise).toBe(53900 + 64900);
    // Two duos beat a pack of 2 of each
    expect(names([2, 0, 2])).toEqual(["2× edamame-jowar-combo"]);
    expect(split([3, 2, 4])?.totalPaise).toBeGreaterThan(0);
    expect(split([3, 2, 4])?.items.reduce((n, i) => n + i.quantity * i.product.packCount, 0)).toBe(9);
  });

  it("says when a mix can't be made from what's on sale", () => {
    expect(split([0, 0, 0])).toBeNull();
    expect(split([1, 0, 0])).toBeNull();
    // Two of one flavour and one of another has no pack or combo
    expect(split([2, 0, 1])).toBeNull();
  });
});
