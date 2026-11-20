// @vitest-environment node
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { handleRazorpayWebhook } from "./webhook.server";
import { fakeSupabase } from "@/test/fake-supabase";

const SECRET = "whsec";
const sign = (b: string) => createHmac("sha256", SECRET).update(b).digest("hex");
const captured = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_1", order_id: "order_1" } } } });

describe("handleRazorpayWebhook", () => {
  it("rejects bad signatures without touching the database", async () => {
    const f = fakeSupabase(() => ({ data: null, error: null }));
    const out = await handleRazorpayWebhook(captured, { signature: "nope", eventId: "evt_1" }, { db: f.client, webhookSecret: SECRET });
    expect(out.status).toBe(401);
    expect(f.calls).toHaveLength(0);
  });

  it("marks the order paid on payment.captured", async () => {
    const f = fakeSupabase(() => ({ data: null, error: null }));
    const out = await handleRazorpayWebhook(captured, { signature: sign(captured), eventId: "evt_1" }, { db: f.client, webhookSecret: SECRET });
    expect(out).toEqual({ status: 200, body: { ok: true, handled: "paid" } });
    expect(f.rpcCalls).toEqual([{ fn: "mark_order_paid", args: { p_razorpay_order_id: "order_1", p_razorpay_payment_id: "pay_1" } }]);
  });

  it("ignores a repeated delivery of the same event", async () => {
    const f = fakeSupabase((q) => (q.table === "payment_events" ? { data: null, error: { message: "dup", code: "23505" } } : { data: null, error: null }));
    const out = await handleRazorpayWebhook(captured, { signature: sign(captured), eventId: "evt_1" }, { db: f.client, webhookSecret: SECRET });
    expect(out.body).toMatchObject({ handled: "duplicate" });
    expect(f.rpcCalls).toHaveLength(0);
  });

  it("records failures and frees the event for retry if the database errors", async () => {
    const failed = JSON.stringify({ event: "payment.failed", payload: { payment: { entity: { id: "pay_2", order_id: "order_2", error_description: "Card declined" } } } });
    const f = fakeSupabase(() => ({ data: null, error: null }));
    const out = await handleRazorpayWebhook(failed, { signature: sign(failed), eventId: "evt_2" }, { db: f.client, webhookSecret: SECRET });
    expect(out.body).toMatchObject({ handled: "failed" });
    expect(f.rpcCalls[0]).toEqual({ fn: "mark_order_payment_failed", args: { p_razorpay_order_id: "order_2", p_reason: "Card declined" } });

    const broken = fakeSupabase(() => ({ data: null, error: null }), () => ({ data: null, error: { message: "db down" } }));
    await expect(handleRazorpayWebhook(captured, { signature: sign(captured), eventId: "evt_3" }, { db: broken.client, webhookSecret: SECRET })).rejects.toThrow("db down");
    expect(broken.calls.some((c) => c.table === "payment_events" && c.action === "delete")).toBe(true);
  });

  it("acknowledges events it doesn't need", async () => {
    const other = JSON.stringify({ event: "refund.created", payload: {} });
    const f = fakeSupabase(() => ({ data: null, error: null }));
    const out = await handleRazorpayWebhook(other, { signature: sign(other), eventId: null }, { db: f.client, webhookSecret: SECRET });
    expect(out.body).toMatchObject({ handled: "ignored" });
  });
});
