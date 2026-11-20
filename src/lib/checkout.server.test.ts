// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { CheckoutError, createCheckout } from "./checkout.server";
import { fakeSupabase, type Query } from "@/test/fake-supabase";

const USER = { id: "11111111-1111-4111-8111-111111111111", email: "asha@example.com" };
const ADDR = "22222222-2222-4222-8222-222222222222";
const P1 = "33333333-3333-4333-8333-333333333333";
const P2 = "44444444-4444-4444-8444-444444444444";

const address = { id: ADDR, label: "Home", full_name: "Asha", phone: "9876543210", line1: "12 Johari Bazaar", line2: null, landmark: null, city: "Jaipur", state: "Rajasthan", pincode: "302003", is_default: true };
const product = (id: string, over: Record<string, unknown> = {}) => ({
  id, slug: id.slice(0, 4), name: `P ${id.slice(0, 2)}`, category: "edamame", status: "live", stock: 10, price_paise: 4900, size_label: "35g",
  product_images: [{ path: "/images/x.svg", position: 0 }], ...over,
});

function setup(products: unknown[], opts: { addr?: unknown; failRzp?: boolean } = {}) {
  const fake = fakeSupabase((q: Query) => {
    if (q.table === "addresses") return { data: opts.addr === undefined ? address : opts.addr, error: null };
    if (q.table === "products") return { data: products, error: null };
    if (q.table === "orders" && q.action === "insert") return { data: { id: "order-uuid", order_number: "RS-2611-001001" }, error: null };
    return { data: null, error: null };
  });
  const createRzpOrder = opts.failRzp
    ? vi.fn().mockRejectedValue(new Error("down"))
    : vi.fn().mockResolvedValue({ id: "order_RZP", amount: 0, currency: "INR", receipt: "", status: "created" });
  const deps = { db: fake.client, shipping: { freeDeliveryFromPaise: 39900, shippingFeePaise: 4900 }, razorpay: { keyId: "k", keySecret: "s" }, createRzpOrder };
  return { ...fake, deps, createRzpOrder };
}

describe("createCheckout", () => {
  it("prices from the database, adds shipping and opens a Razorpay order", async () => {
    const s = setup([product(P1), product(P2, { price_paise: 34900, category: "creamy" })]);
    const out = await createCheckout(USER, { addressId: ADDR, items: [{ productId: P1, quantity: 1 }, { productId: P1, quantity: 1 }, { productId: P2, quantity: 1 }] }, s.deps);

    expect(out).toEqual({ orderId: "order-uuid", orderNumber: "RS-2611-001001", razorpayOrderId: "order_RZP", amountPaise: 44700, currency: "INR" });
    const orderInsert = s.calls.find((c) => c.table === "orders" && c.action === "insert")!;
    expect(orderInsert.payload).toMatchObject({ user_id: USER.id, subtotal_paise: 44700, shipping_paise: 0, total_paise: 44700 });
    expect((orderInsert.payload as { shipping_address: { city: string } }).shipping_address.city).toBe("Jaipur");

    const items = s.calls.find((c) => c.table === "order_items")!.payload as { product_id: string; quantity: number; line_total_paise: number }[];
    expect(items.find((i) => i.product_id === P1)).toMatchObject({ quantity: 2, line_total_paise: 9800 });
    expect(s.createRzpOrder).toHaveBeenCalledWith(expect.objectContaining({ amountPaise: 44700, receipt: "RS-2611-001001" }), { keyId: "k", keySecret: "s" });
    expect(s.calls.some((c) => c.table === "orders" && c.action === "update" && (c.payload as { razorpay_order_id: string }).razorpay_order_id === "order_RZP")).toBe(true);
  });

  it("charges shipping on small orders", async () => {
    const s = setup([product(P1)]);
    const out = await createCheckout(USER, { addressId: ADDR, items: [{ productId: P1, quantity: 1 }] }, s.deps);
    expect(out.amountPaise).toBe(9800);
  });

  it("refuses someone else's address", async () => {
    const s = setup([product(P1)], { addr: null });
    await expect(createCheckout(USER, { addressId: ADDR, items: [{ productId: P1, quantity: 1 }] }, s.deps)).rejects.toMatchObject({ status: 400 });
    const addrQuery = s.calls.find((c) => c.table === "addresses")!;
    expect(addrQuery.filters).toContainEqual(["user_id", "eq", USER.id]);
  });

  it("stops on unavailable or short-stock items, with details", async () => {
    const s = setup([product(P1, { stock: 1 }), product(P2, { status: "waitlist" })]);
    const err = await createCheckout(USER, { addressId: ADDR, items: [{ productId: P1, quantity: 2 }, { productId: P2, quantity: 1 }] }, s.deps).catch((e) => e);
    expect(err).toBeInstanceOf(CheckoutError);
    expect(err.status).toBe(409);
    expect(err.details).toEqual(expect.arrayContaining([expect.stringMatching(/Only 1/), expect.stringMatching(/no longer available/)]));
    expect(s.calls.some((c) => c.table === "orders")).toBe(false);
  });

  it("removes the order if Razorpay is down", async () => {
    const s = setup([product(P1)], { failRzp: true });
    await expect(createCheckout(USER, { addressId: ADDR, items: [{ productId: P1, quantity: 1 }] }, s.deps)).rejects.toMatchObject({ status: 502 });
    expect(s.calls.some((c) => c.table === "orders" && c.action === "delete")).toBe(true);
  });
});
