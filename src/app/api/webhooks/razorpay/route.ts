import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleRazorpayWebhook } from "@/lib/webhook.server";

/* Razorpay → Settings → Webhooks: point to https://YOUR-SITE/api/webhooks/razorpay
   with events payment.captured, payment.failed and order.paid. */
export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!isSupabaseConfigured() || !secret) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const rawBody = await req.text();
  try {
    const out = await handleRazorpayWebhook(
      rawBody,
      { signature: req.headers.get("x-razorpay-signature"), eventId: req.headers.get("x-razorpay-event-id") },
      { db: createAdminClient(), webhookSecret: secret },
    );
    return NextResponse.json(out.body, { status: out.status });
  } catch (e) {
    console.error("razorpay webhook:", e);
    return NextResponse.json({ error: "Temporary failure" }, { status: 500 }); // Razorpay retries
  }
}
