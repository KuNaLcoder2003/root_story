import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { createRazorpayOrder, verifyPaymentSignature, verifyWebhookSignature } from "./razorpay";

const secret = "test_secret";
const sign = (s: string, key = secret) => createHmac("sha256", key).update(s).digest("hex");

describe("razorpay signatures", () => {
  it("accepts a genuine checkout signature", () => {
    const signature = sign("order_1|pay_1");
    expect(verifyPaymentSignature({ razorpayOrderId: "order_1", razorpayPaymentId: "pay_1", signature }, secret)).toBe(true);
  });
  it("rejects tampered or empty signatures", () => {
    const signature = sign("order_1|pay_1");
    expect(verifyPaymentSignature({ razorpayOrderId: "order_2", razorpayPaymentId: "pay_1", signature }, secret)).toBe(false);
    expect(verifyPaymentSignature({ razorpayOrderId: "order_1", razorpayPaymentId: "pay_1", signature: "" }, secret)).toBe(false);
    expect(verifyPaymentSignature({ razorpayOrderId: "order_1", razorpayPaymentId: "pay_1", signature }, "")).toBe(false);
    expect(verifyPaymentSignature({ razorpayOrderId: "order_1", razorpayPaymentId: "pay_1", signature: signature.slice(2) }, secret)).toBe(false);
  });
  it("verifies webhooks over the raw body", () => {
    const body = '{"event":"payment.captured"}';
    expect(verifyWebhookSignature(body, sign(body, "wh"), "wh")).toBe(true);
    expect(verifyWebhookSignature(body + " ", sign(body, "wh"), "wh")).toBe(false);
    expect(verifyWebhookSignature(body, null, "wh")).toBe(false);
  });
});

describe("createRazorpayOrder", () => {
  it("posts amount in paise with basic auth", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "order_X", amount: 9800, currency: "INR", receipt: "RS-1", status: "created" })));
    const order = await createRazorpayOrder({ amountPaise: 9800, receipt: "RS-1" }, { keyId: "rzp_test_k", keySecret: "s" }, fetchMock);
    expect(order.id).toBe("order_X");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.razorpay.com/v1/orders");
    expect(JSON.parse(init.body)).toMatchObject({ amount: 9800, currency: "INR", receipt: "RS-1" });
    expect(init.headers.Authorization).toBe("Basic " + Buffer.from("rzp_test_k:s").toString("base64"));
  });
  it("throws a readable error when Razorpay refuses", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("bad key", { status: 401 }));
    await expect(createRazorpayOrder({ amountPaise: 100, receipt: "x" }, { keyId: "k", keySecret: "s" }, fetchMock)).rejects.toThrow(/401/);
  });
});
