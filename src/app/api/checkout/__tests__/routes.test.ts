// @vitest-environment node
import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase } from "@/test/fake-supabase";

/* The route handlers with auth, Supabase and Razorpay swapped for fakes. */

const state = vi.hoisted(() => ({
  user: null as null | { id: string; email: string; fullName: string; isAdmin: boolean },
  admin: null as unknown,
  server: null as unknown,
  createCheckout: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getSessionUser: async () => state.user }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => state.admin }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => state.server }));
vi.mock("@/lib/env", async (orig) => ({
  ...(await orig<typeof import("@/lib/env")>()),
  isSupabaseConfigured: () => true,
  isRazorpayConfigured: () => true,
  getPublicEnv: () => ({ siteUrl: "http://localhost:3000", supabaseUrl: "https://x.supabase.co", supabaseAnonKey: "anon", razorpayKeyId: "rzp_test_key" }),
}));
vi.mock("@/lib/checkout.server", async (orig) => ({
  ...(await orig<typeof import("@/lib/checkout.server")>()),
  createCheckout: state.createCheckout,
}));

const { POST: checkout } = await import("../route");
const { POST: verify } = await import("../verify/route");
const { CheckoutError } = await import("@/lib/checkout.server");

const req = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://localhost:3000/api/checkout", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", ...headers } });

const ID = "6f1c2a8e-3b4d-4e5f-8a9b-0c1d2e3f4a5b";
const asha = { id: ID, email: "asha@example.com", fullName: "Asha", isAdmin: false };

beforeEach(() => {
  state.user = null;
  state.createCheckout.mockReset();
  process.env.RAZORPAY_KEY_SECRET = "secret";
});

describe("POST /api/checkout", () => {
  it("needs a signed-in customer", async () => {
    const res = await checkout(req({ addressId: ID, items: [{ productId: ID, quantity: 1 }] }));
    expect(res.status).toBe(401);
  });

  it("blocks cross-site requests", async () => {
    state.user = asha;
    const res = await checkout(req({}, { origin: "https://evil.example" }));
    expect(res.status).toBe(403);
  });

  it("validates the payload", async () => {
    state.user = asha;
    const res = await checkout(req({ addressId: ID, items: [] }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/empty/);
  });

  it("ignores any price the browser sends and returns Razorpay details", async () => {
    state.user = asha;
    state.createCheckout.mockResolvedValue({ orderId: "o1", orderNumber: "RS-1", razorpayOrderId: "order_1", amountPaise: 9800, currency: "INR" });
    const res = await checkout(req({ addressId: ID, items: [{ productId: ID, quantity: 2, unitPricePaise: 1 }], totalPaise: 1 }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toMatchObject({ razorpayOrderId: "order_1", amountPaise: 9800, keyId: "rzp_test_key", email: "asha@example.com" });
    expect(state.createCheckout.mock.calls[0][1]).toEqual({ addressId: ID, items: [{ productId: ID, quantity: 2 }] });
  });

  it("passes stock problems back to the customer", async () => {
    state.user = asha;
    state.createCheckout.mockRejectedValue(new CheckoutError("Some items need a look", 409, ["Only 1 of X left"]));
    const res = await checkout(req({ addressId: ID, items: [{ productId: ID, quantity: 2 }] }));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "Some items need a look", details: ["Only 1 of X left"] });
  });
});

describe("POST /api/checkout/verify", () => {
  const sig = (o: string, p: string) => createHmac("sha256", "secret").update(`${o}|${p}`).digest("hex");

  it("rejects a forged signature", async () => {
    state.user = asha;
    const res = await verify(req({ razorpay_order_id: "order_1", razorpay_payment_id: "pay_1", razorpay_signature: "forged" }));
    expect(res.status).toBe(400);
  });

  it("only confirms the customer's own order", async () => {
    state.user = asha;
    state.server = fakeSupabase(() => ({ data: null, error: null })).client;
    const res = await verify(req({ razorpay_order_id: "order_1", razorpay_payment_id: "pay_1", razorpay_signature: sig("order_1", "pay_1") }));
    expect(res.status).toBe(404);
  });

  it("marks a verified payment as paid", async () => {
    state.user = asha;
    state.server = fakeSupabase(() => ({ data: { id: "o1" }, error: null })).client;
    const admin = fakeSupabase(() => ({ data: null, error: null }), () => ({ data: { id: "o1", order_number: "RS-1", status: "paid" }, error: null }));
    state.admin = admin.client;
    const res = await verify(req({ razorpay_order_id: "order_1", razorpay_payment_id: "pay_1", razorpay_signature: sig("order_1", "pay_1") }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ orderId: "o1", orderNumber: "RS-1", status: "paid" });
    expect(admin.rpcCalls[0]).toEqual({ fn: "mark_order_paid", args: { p_razorpay_order_id: "order_1", p_razorpay_payment_id: "pay_1" } });
  });
});
