import type { SupabaseClient } from "@supabase/supabase-js";
import { computeTotals, type ShippingRules } from "./pricing";
import { mapAddressRow, toShippingAddress, type AddressRow } from "./mappers";
import { createRazorpayOrder, type RazorpayOrder } from "./razorpay";
import type { CheckoutInput } from "./validation";
import type { Category } from "./types";

/* Creates an order from a jhola. Everything is re-read from the database:
   prices, stock and the address. Nothing the browser sends about money is trusted. */

export class CheckoutError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: string[],
  ) {
    super(message);
  }
}

export interface CheckoutDeps {
  db: SupabaseClient; // service role
  shipping: ShippingRules;
  razorpay: { keyId: string; keySecret: string };
  createRzpOrder?: typeof createRazorpayOrder;
}

export interface CheckoutResult {
  orderId: string;
  orderNumber: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: "INR";
}

interface ProductForCheckout {
  id: string;
  slug: string;
  name: string;
  category: Category;
  status: string;
  stock: number;
  price_paise: number;
  size_label: string;
  product_images: { path: string; position: number }[] | null;
}

export async function createCheckout(
  user: { id: string; email: string },
  input: CheckoutInput,
  deps: CheckoutDeps,
): Promise<CheckoutResult> {
  const { db } = deps;

  // Merge duplicate lines
  const qty = new Map<string, number>();
  for (const i of input.items) qty.set(i.productId, Math.min((qty.get(i.productId) ?? 0) + i.quantity, 20));

  const { data: addressRow, error: addrErr } = await db
    .from("addresses")
    .select("id, label, full_name, phone, line1, line2, landmark, city, state, pincode, is_default")
    .eq("id", input.addressId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (addrErr) throw new CheckoutError("Could not load your address", 500);
  if (!addressRow) throw new CheckoutError("Choose a delivery address", 400);

  const { data: products, error: prodErr } = await db
    .from("products")
    .select("id, slug, name, category, status, stock, price_paise, size_label, product_images(path, position)")
    .in("id", [...qty.keys()]);
  if (prodErr) throw new CheckoutError("Could not load products", 500);

  const byId = new Map((products as ProductForCheckout[]).map((p) => [p.id, p]));
  const problems: string[] = [];
  for (const [id, q] of qty) {
    const p = byId.get(id);
    if (!p || p.status !== "live") problems.push("An item in your jhola is no longer available");
    else if (p.stock < q) problems.push(p.stock > 0 ? `Only ${p.stock} of ${p.name} left` : `${p.name} is out of stock`);
  }
  if (problems.length) throw new CheckoutError("Some items need a look before you pay", 409, problems);

  const lines = [...qty].map(([id, quantity]) => {
    const p = byId.get(id)!;
    const image = [...(p.product_images ?? [])].sort((a, b) => a.position - b.position)[0]?.path ?? null;
    return { p, quantity, image };
  });
  const totals = computeTotals(
    lines.map((l) => ({ unitPricePaise: l.p.price_paise, quantity: l.quantity, category: l.p.category })),
    deps.shipping,
  );

  const { data: order, error: orderErr } = await db
    .from("orders")
    .insert({
      user_id: user.id,
      customer_email: user.email,
      subtotal_paise: totals.subtotalPaise,
      shipping_paise: totals.shippingPaise,
      discount_paise: totals.discountPaise,
      total_paise: totals.totalPaise,
      shipping_address: toShippingAddress(mapAddressRow(addressRow as AddressRow)),
    })
    .select("id, order_number")
    .single();
  if (orderErr || !order) throw new CheckoutError("Could not create your order", 500);

  const { error: itemsErr } = await db.from("order_items").insert(
    lines.map((l) => ({
      order_id: order.id,
      product_id: l.p.id,
      product_name: l.p.name,
      product_slug: l.p.slug,
      size_label: l.p.size_label,
      image_path: l.image,
      unit_price_paise: l.p.price_paise,
      quantity: l.quantity,
      line_total_paise: l.p.price_paise * l.quantity,
    })),
  );
  if (itemsErr) {
    await db.from("orders").delete().eq("id", order.id);
    throw new CheckoutError("Could not save your order", 500);
  }

  let rzp: RazorpayOrder;
  try {
    rzp = await (deps.createRzpOrder ?? createRazorpayOrder)(
      { amountPaise: totals.totalPaise, receipt: order.order_number, notes: { order_id: order.id, order_number: order.order_number } },
      deps.razorpay,
    );
  } catch (e) {
    console.error(e);
    await db.from("orders").delete().eq("id", order.id);
    throw new CheckoutError("Payment service is unavailable. Please try again in a minute.", 502);
  }

  await db.from("orders").update({ razorpay_order_id: rzp.id }).eq("id", order.id);
  await db.from("order_events").insert({ order_id: order.id, status: "pending_payment", note: "Order placed, awaiting payment" });

  return {
    orderId: order.id,
    orderNumber: order.order_number,
    razorpayOrderId: rzp.id,
    amountPaise: totals.totalPaise,
    currency: "INR",
  };
}
