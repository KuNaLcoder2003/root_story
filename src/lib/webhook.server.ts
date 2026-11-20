import type { SupabaseClient } from "@supabase/supabase-js";
import { verifyWebhookSignature } from "./razorpay";

/* Razorpay webhook handling, separated from the route so it can be tested.
   Safe to receive the same event many times. */

interface WebhookPayload {
  event: string;
  payload?: {
    payment?: { entity?: { id?: string; order_id?: string; error_description?: string } };
    order?: { entity?: { id?: string } };
  };
}

export type WebhookOutcome =
  | { status: 401; body: { error: string } }
  | { status: 400; body: { error: string } }
  | { status: 200; body: { ok: true; handled: string } };

export async function handleRazorpayWebhook(
  rawBody: string,
  headers: { signature: string | null; eventId: string | null },
  deps: { db: SupabaseClient; webhookSecret: string },
): Promise<WebhookOutcome> {
  if (!verifyWebhookSignature(rawBody, headers.signature, deps.webhookSecret)) {
    return { status: 401, body: { error: "Invalid signature" } };
  }

  let data: WebhookPayload;
  try {
    data = JSON.parse(rawBody) as WebhookPayload;
  } catch {
    return { status: 400, body: { error: "Invalid JSON" } };
  }

  const eventId = headers.eventId ?? `${data.event}:${data.payload?.payment?.entity?.id ?? data.payload?.order?.entity?.id ?? "unknown"}`;
  const { error: dupErr } = await deps.db.from("payment_events").insert({ id: eventId, event: data.event, payload: data });
  if (dupErr) {
    // 23505 = already processed. Anything else: let Razorpay retry later.
    if (dupErr.code === "23505") return { status: 200, body: { ok: true, handled: "duplicate" } };
    throw new Error(dupErr.message);
  }

  const payment = data.payload?.payment?.entity;
  const orderId = data.payload?.order?.entity?.id ?? payment?.order_id;

  if ((data.event === "payment.captured" || data.event === "order.paid") && orderId && payment?.id) {
    const { error } = await deps.db.rpc("mark_order_paid", { p_razorpay_order_id: orderId, p_razorpay_payment_id: payment.id });
    if (error) {
      await deps.db.from("payment_events").delete().eq("id", eventId); // allow the retry to try again
      throw new Error(error.message);
    }
    return { status: 200, body: { ok: true, handled: "paid" } };
  }

  if (data.event === "payment.failed" && orderId) {
    await deps.db.rpc("mark_order_payment_failed", { p_razorpay_order_id: orderId, p_reason: payment?.error_description ?? null });
    return { status: 200, body: { ok: true, handled: "failed" } };
  }

  return { status: 200, body: { ok: true, handled: "ignored" } };
}
