import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { isSameOrigin, jsonError } from "@/lib/http";
import { verifyPaymentSignature } from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { verifyPaymentSchema } from "@/lib/validation";

/** Called by the browser after Razorpay Checkout succeeds. The webhook is the
    backup if the browser closes before this runs. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Forbidden", 403);
  if (!isSupabaseConfigured()) return jsonError("Not set up", 503);
  const user = await getSessionUser();
  if (!user) return jsonError("Please log in", 401);

  const parsed = verifyPaymentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid payment details", 400);
  const p = parsed.data;

  const ok = verifyPaymentSignature(
    { razorpayOrderId: p.razorpay_order_id, razorpayPaymentId: p.razorpay_payment_id, signature: p.razorpay_signature },
    process.env.RAZORPAY_KEY_SECRET ?? "",
  );
  if (!ok) return jsonError("We couldn't verify this payment. If money was taken, it will be refunded or confirmed shortly.", 400);

  // The order must belong to this customer
  const supabase = await createClient();
  const { data: mine } = await supabase.from("orders").select("id").eq("razorpay_order_id", p.razorpay_order_id).maybeSingle();
  if (!mine) return jsonError("Order not found", 404);

  const { data, error } = await createAdminClient().rpc("mark_order_paid", {
    p_razorpay_order_id: p.razorpay_order_id,
    p_razorpay_payment_id: p.razorpay_payment_id,
  });
  if (error) {
    console.error("verify:", error.message);
    return jsonError("Payment received but we couldn't update your order yet. It will update automatically.", 500);
  }
  const order = data as { id: string; order_number: string; status: string };
  return NextResponse.json({ orderId: order.id, orderNumber: order.order_number, status: order.status });
}
