import { describe, expect, it } from "vitest";
import { formatRupees, rupeesToPaise } from "./money";
import { computeTotals } from "./pricing";
import { slugify } from "./slug";
import { safeNextPath } from "./safe-redirect";
import { resolveImageUrl, checkImageFile, storagePathFor } from "./images";
import { gstBreakdown } from "./invoice";
import { adminNextStatuses, canTransition, isPaid, isPayable, trackingProgress } from "./order-status";

const rules = { freeDeliveryFromPaise: 39900, shippingFeePaise: 4900 };

describe("money", () => {
  it("formats rupees with Indian grouping", () => {
    expect(formatRupees(34900)).toBe("₹349");
    expect(formatRupees(129900)).toBe("₹1,299");
    expect(formatRupees(12345678)).toBe("₹1,23,456.78");
    expect(formatRupees(4950)).toBe("₹49.50");
  });
  it("converts rupees to paise without float drift", () => {
    expect(rupeesToPaise(3.49)).toBe(349);
    expect(rupeesToPaise(19.99)).toBe(1999);
  });
});

describe("computeTotals", () => {
  it("charges shipping below the free-delivery threshold", () => {
    const t = computeTotals([{ unitPricePaise: 4900, quantity: 2, category: "edamame" }], rules);
    expect(t).toMatchObject({ subtotalPaise: 9800, shippingPaise: 4900, totalPaise: 14700, freeDelivery: false, remainingForFreePaise: 30100, itemCount: 2 });
  });
  it("is free at exactly the threshold", () => {
    const t = computeTotals([{ unitPricePaise: 39900, quantity: 1, category: "creamy" }], rules);
    expect(t.shippingPaise).toBe(0);
    expect(t.freeDelivery).toBe(true);
    expect(t.remainingForFreePaise).toBe(0);
  });
  it("makes delivery free when a Crunch Box is in the jhola", () => {
    const t = computeTotals(
      [
        { unitPricePaise: 19900, quantity: 1, category: "box" },
        { unitPricePaise: 4900, quantity: 1, category: "chips" },
      ],
      rules,
    );
    expect(t.shippingPaise).toBe(0);
    expect(t.totalPaise).toBe(24800);
  });
  it("is all zeros for an empty jhola", () => {
    expect(computeTotals([], rules)).toMatchObject({ subtotalPaise: 0, shippingPaise: 0, totalPaise: 0, freeDelivery: false });
  });
});

describe("order status", () => {
  it("follows the same transitions as the database", () => {
    expect(canTransition("paid", "packed")).toBe(true);
    expect(canTransition("packed", "delivered")).toBe(false);
    expect(canTransition("delivered", "paid")).toBe(false);
    expect(canTransition("cancelled", "paid")).toBe(false);
  });
  it("never lets admins set payment statuses by hand", () => {
    expect(adminNextStatuses("pending_payment")).toEqual(["cancelled"]);
    expect(adminNextStatuses("paid")).toEqual(["packed", "cancelled", "refunded"]);
  });
  it("knows payable, paid and tracking progress", () => {
    expect(isPayable("payment_failed")).toBe(true);
    expect(isPayable("paid")).toBe(false);
    expect(isPaid("shipped")).toBe(true);
    expect(isPaid("cancelled")).toBe(false);
    expect(trackingProgress("shipped")).toBe(2);
    expect(trackingProgress("cancelled")).toBe(-1);
  });
});

describe("helpers", () => {
  it("slugifies names", () => {
    expect(slugify("Gud & Til Crunch!")).toBe("gud-and-til-crunch");
    expect(slugify("  Café Crème  ")).toBe("cafe-creme");
    expect(slugify("---")).toBe("");
  });
  it("only redirects to same-site paths", () => {
    expect(safeNextPath("/checkout")).toBe("/checkout");
    expect(safeNextPath("https://evil.com")).toBe("/account");
    expect(safeNextPath("//evil.com")).toBe("/account");
    expect(safeNextPath("/\\evil.com")).toBe("/account");
    expect(safeNextPath(null, "/")).toBe("/");
  });
  it("resolves image paths", () => {
    const base = "https://abc.supabase.co";
    expect(resolveImageUrl("/images/a.svg", base)).toBe("/images/a.svg");
    expect(resolveImageUrl("https://cdn.x/a.jpg", base)).toBe("https://cdn.x/a.jpg");
    expect(resolveImageUrl("p1/photo 1.webp", base)).toBe("https://abc.supabase.co/storage/v1/object/public/product-images/p1/photo%201.webp");
    expect(resolveImageUrl(null, base)).toBeNull();
    expect(resolveImageUrl("p1/x.webp", "")).toBeNull();
  });
  it("checks uploads", () => {
    expect(checkImageFile({ type: "image/webp", size: 1000 })).toBeNull();
    expect(checkImageFile({ type: "image/gif", size: 1000 })).toMatch(/JPG/);
    expect(checkImageFile({ type: "image/png", size: 6 * 1024 * 1024 })).toMatch(/5 MB/);
    expect(storagePathFor("p1", "My Photo.JPG", "u1")).toBe("p1/u1.jpg");
  });
  it("splits GST by state", () => {
    const intra = gstBreakdown(10500, 5, "Rajasthan", "rajasthan");
    expect(intra).toMatchObject({ taxablePaise: 10000, cgstPaise: 250, sgstPaise: 250, igstPaise: 0, intraState: true });
    const inter = gstBreakdown(10500, 5, "Rajasthan", "Delhi");
    expect(inter).toMatchObject({ igstPaise: 500, cgstPaise: 0, intraState: false });
    const odd = gstBreakdown(4900, 12, "Rajasthan", "Rajasthan");
    expect(odd.taxablePaise + odd.cgstPaise + odd.sgstPaise).toBe(4900);
  });
});
