import type { OrderStatus } from "./types";

/* Mirrors public.order_transition_allowed() in the migration. */
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["paid", "payment_failed", "cancelled"],
  payment_failed: ["paid", "cancelled"],
  paid: ["packed", "cancelled", "refunded"],
  packed: ["shipped", "cancelled"],
  shipped: ["out_for_delivery", "delivered"],
  out_for_delivery: ["delivered"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return NEXT[from].includes(to);
}

/** Statuses an admin can move an order to by hand (payment ones come from Razorpay) */
export function adminNextStatuses(from: OrderStatus): OrderStatus[] {
  return NEXT[from].filter((s) => s !== "paid" && s !== "payment_failed");
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  payment_failed: "Payment failed",
  paid: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const STATUS_TONE: Record<OrderStatus, "neutral" | "good" | "warn" | "bad"> = {
  pending_payment: "warn",
  payment_failed: "bad",
  paid: "good",
  packed: "good",
  shipped: "good",
  out_for_delivery: "good",
  delivered: "good",
  cancelled: "neutral",
  refunded: "neutral",
};

/** The delivery journey shown on the tracking timeline */
export const TRACKING_STEPS: OrderStatus[] = ["paid", "packed", "shipped", "out_for_delivery", "delivered"];

/** How far along the journey an order is: index into TRACKING_STEPS, or -1 */
export function trackingProgress(status: OrderStatus): number {
  return TRACKING_STEPS.indexOf(status);
}

export function isPayable(status: OrderStatus): boolean {
  return status === "pending_payment" || status === "payment_failed";
}

export function isPaid(status: OrderStatus): boolean {
  return !["pending_payment", "payment_failed", "cancelled"].includes(status);
}
