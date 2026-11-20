import { describe, expect, it } from "vitest";
import { addressSchema, checkoutSchema, fieldErrors, passwordSchema, productSchema, profileSchema, signUpSchema } from "./validation";

const address = {
  label: "Home", fullName: "Asha Sharma", phone: "+91 98765 43210", line1: "12 Johari Bazaar",
  line2: "", landmark: "", city: "Jaipur", state: "Rajasthan", pincode: "302003", isDefault: true,
};

describe("validation", () => {
  it("normalises Indian phone numbers and empty optionals", () => {
    const r = addressSchema.parse(address);
    expect(r.phone).toBe("9876543210");
    expect(r.line2).toBeNull();
  });
  it("rejects bad pincodes, phones and states with friendly messages", () => {
    const r = addressSchema.safeParse({ ...address, pincode: "012345", phone: "12345", state: "Atlantis" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const e = fieldErrors(r.error);
      expect(e.pincode).toMatch(/6-digit/);
      expect(e.phone).toMatch(/10-digit/);
      expect(e.state).toBe("Choose a state");
    }
  });
  it("requires strong-enough passwords and real emails", () => {
    expect(passwordSchema.safeParse("short1").success).toBe(false);
    expect(passwordSchema.safeParse("onlyletters").success).toBe(false);
    expect(passwordSchema.safeParse("peanut2026").success).toBe(true);
    const s = signUpSchema.safeParse({ fullName: "A", email: "nope", password: "peanut2026" });
    expect(s.success).toBe(false);
    expect(signUpSchema.parse({ fullName: "Asha", email: " Asha@Example.COM ", password: "peanut2026" }).email).toBe("asha@example.com");
  });
  it("lets the phone on a profile be blank", () => {
    expect(profileSchema.parse({ fullName: "Asha", phone: "", marketingOptIn: false }).phone).toBeNull();
    expect(profileSchema.parse({ fullName: "Asha", phone: "098765 43210" }).phone).toBe("9876543210");
  });
  it("bounds checkout payloads", () => {
    const id = "6f1c2a8e-3b4d-4e5f-8a9b-0c1d2e3f4a5b";
    expect(checkoutSchema.safeParse({ addressId: id, items: [] }).success).toBe(false);
    expect(checkoutSchema.safeParse({ addressId: id, items: [{ productId: id, quantity: 21 }] }).success).toBe(false);
    expect(checkoutSchema.safeParse({ addressId: id, items: [{ productId: id, quantity: 2 }] }).success).toBe(true);
    expect(checkoutSchema.safeParse({ addressId: "x", items: [{ productId: id, quantity: 2 }] }).success).toBe(false);
  });
  it("turns admin product form values into paise", () => {
    const p = productSchema.parse({
      name: "Gud Til", slug: "gud-til", category: "crunchy", status: "waitlist", pricePaise: "399.50",
      compareAtPaise: "", stock: "10", rating: "", facts: [["Palm oil", "None"]], launchAt: "2027-02-01",
    });
    expect(p.pricePaise).toBe(39950);
    expect(p.compareAtPaise).toBeNull();
    expect(p.rating).toBeNull();
    expect(p.launchAt).toMatch(/^2027-02-01/);
    expect(productSchema.safeParse({ name: "X Y", slug: "Bad Slug", category: "creamy", status: "live", pricePaise: "1", stock: "1" }).success).toBe(false);
  });
});
