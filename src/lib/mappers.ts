import type { Address, Order, OrderEvent, OrderItem, OrderStatus, ShippingAddress } from "./types";
import type { AddressInput } from "./validation";

export interface AddressRow {
  id: string;
  label: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
}

export function mapAddressRow(r: AddressRow): Address {
  return {
    id: r.id,
    label: r.label,
    fullName: r.full_name,
    phone: r.phone,
    line1: r.line1,
    line2: r.line2,
    landmark: r.landmark,
    city: r.city,
    state: r.state,
    pincode: r.pincode,
    isDefault: r.is_default,
  };
}

export function addressInputToRow(a: AddressInput, userId: string) {
  return {
    user_id: userId,
    label: a.label,
    full_name: a.fullName,
    phone: a.phone,
    line1: a.line1,
    line2: a.line2,
    landmark: a.landmark,
    city: a.city,
    state: a.state,
    pincode: a.pincode,
    is_default: a.isDefault,
  };
}

/** What gets frozen onto an order, so later address edits don't rewrite history */
export function toShippingAddress(a: Address): ShippingAddress {
  return {
    fullName: a.fullName,
    phone: a.phone,
    line1: a.line1,
    line2: a.line2,
    landmark: a.landmark,
    city: a.city,
    state: a.state,
    pincode: a.pincode,
  };
}

export interface OrderRow {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_email: string;
  status: OrderStatus;
  subtotal_paise: number;
  shipping_paise: number;
  discount_paise: number;
  total_paise: number;
  shipping_address: ShippingAddress;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  paid_at: string | null;
  invoice_number: string | null;
  courier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  needs_attention: boolean;
  created_at: string;
  order_items?: {
    id: string;
    product_id: string | null;
    product_name: string;
    product_slug: string;
    size_label: string;
    image_path: string | null;
    unit_price_paise: number;
    quantity: number;
    line_total_paise: number;
  }[];
  order_events?: { status: OrderStatus; note: string | null; created_at: string }[];
}

export const ORDER_SELECT =
  "*, order_items(id, product_id, product_name, product_slug, size_label, image_path, unit_price_paise, quantity, line_total_paise), order_events(status, note, created_at)";

export function mapOrderRow(r: OrderRow): Order {
  const items: OrderItem[] = (r.order_items ?? []).map((i) => ({
    id: i.id,
    productId: i.product_id,
    productName: i.product_name,
    productSlug: i.product_slug,
    sizeLabel: i.size_label,
    imagePath: i.image_path,
    unitPricePaise: i.unit_price_paise,
    quantity: i.quantity,
    lineTotalPaise: i.line_total_paise,
  }));
  const events: OrderEvent[] = [...(r.order_events ?? [])]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((e) => ({ status: e.status, note: e.note, createdAt: e.created_at }));
  return {
    id: r.id,
    orderNumber: r.order_number,
    userId: r.user_id,
    customerEmail: r.customer_email,
    status: r.status,
    subtotalPaise: r.subtotal_paise,
    shippingPaise: r.shipping_paise,
    discountPaise: r.discount_paise,
    totalPaise: r.total_paise,
    shippingAddress: r.shipping_address,
    razorpayOrderId: r.razorpay_order_id,
    razorpayPaymentId: r.razorpay_payment_id,
    paidAt: r.paid_at,
    invoiceNumber: r.invoice_number,
    courier: r.courier,
    trackingNumber: r.tracking_number,
    trackingUrl: r.tracking_url,
    needsAttention: r.needs_attention,
    createdAt: r.created_at,
    items,
    events,
  };
}
