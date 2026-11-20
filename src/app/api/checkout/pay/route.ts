import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getPublicEnv, isRazorpayConfigured, isSupabaseConfigured } from "@/lib/env";
import { isSameOrigin, jsonError } from "@/lib/http";
import { isPayable } from "@/lib/order-status";
import { createClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/types";

/** Re-open payment for an order that wasn't paid (Razorpay orders accept retries) */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Forbidden", 403);
  if (!isSupabaseConfigured() || !isRazorpayConfigured()) return jsonError("Payments aren't set up yet", 503);
  const user = await getSessionUser();
  if (!user) return jsonError("Please log in", 401);

  const parsed = z.object({ orderId: z.uuid() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid order", 400);

  const supabase = await createClient(); // RLS: only the owner's orders are visible
  const { data: order } = await supabase
    .from("orders")
    .select("id, order_number, status, total_paise, razorpay_order_id")
    .eq("id", parsed.data.orderId)
    .maybeSingle();
  if (!order) return jsonError("Order not found", 404);
  if (!isPayable(order.status as OrderStatus) || !order.razorpay_order_id) return jsonError("This order can't be paid now", 409);

  return NextResponse.json({
    orderId: order.id,
    orderNumber: order.order_number,
    razorpayOrderId: order.razorpay_order_id,
    amountPaise: order.total_paise,
    currency: "INR",
    keyId: getPublicEnv().razorpayKeyId,
    email: user.email,
    name: user.fullName,
  });
}
