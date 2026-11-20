import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { CheckoutError, createCheckout } from "@/lib/checkout.server";
import { getPublicEnv, getShippingConfig, isRazorpayConfigured, isSupabaseConfigured } from "@/lib/env";
import { isSameOrigin, jsonError } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkoutSchema } from "@/lib/validation";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Forbidden", 403);
  if (!isSupabaseConfigured()) return jsonError("Checkout isn't set up yet", 503);
  if (!isRazorpayConfigured()) return jsonError("Payments aren't set up yet. Add the Razorpay keys to .env.local.", 503);

  const user = await getSessionUser();
  if (!user) return jsonError("Please log in to check out", 401);

  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid checkout", 400);

  try {
    const result = await createCheckout({ id: user.id, email: user.email }, parsed.data, {
      db: createAdminClient(),
      shipping: getShippingConfig(),
      razorpay: { keyId: getPublicEnv().razorpayKeyId, keySecret: process.env.RAZORPAY_KEY_SECRET! },
    });
    return NextResponse.json({ ...result, keyId: getPublicEnv().razorpayKeyId, email: user.email, name: user.fullName });
  } catch (e) {
    if (e instanceof CheckoutError) return jsonError(e.message, e.status, e.details);
    console.error("checkout:", e);
    return jsonError("Something went wrong. Please try again.", 500);
  }
}
