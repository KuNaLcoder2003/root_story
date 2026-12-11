/* Shared domain types. DB rows are snake_case; the app uses camelCase. */

/* Snacks first. The peanut-butter categories stay so old orders and archived products still load. */
export const CATEGORIES = ["edamame", "chips", "puffs", "makhana", "box", "creamy", "crunchy", "flavoured"] as const;
export type Category = (typeof CATEGORIES)[number];

/* Pack colours: green = edamame lime, sage = spinach, blue = jowar, mustard = boxes; rose is the old range */
export const TONES = ["green", "sage", "blue", "mustard", "rose"] as const;
export type Tone = (typeof TONES)[number];

export const PRODUCT_STATUSES = ["draft", "waitlist", "live", "archived"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const ORDER_STATUSES = [
  "pending_payment",
  "payment_failed",
  "paid",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "refunded",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface ProductImage {
  url: string;
  alt: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Category;
  status: ProductStatus;
  tag: string;
  tone: Tone;
  note: string;
  description: string;
  sizeLabel: string;
  /** How many 100g packs this option holds (2, 3 or 4 for snacks; 1 for the old range) */
  packCount: number;
  pricePaise: number;
  compareAtPaise: number | null;
  stock: number;
  rating: number | null;
  ingredients: string;
  facts: [string, string][];
  images: ProductImage[];
  launchAt: string | null;
  sortOrder: number;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

/** Address as frozen onto an order */
export type ShippingAddress = Omit<Address, "id" | "isDefault" | "label">;

export interface OrderItem {
  id: string;
  productId: string | null;
  productName: string;
  productSlug: string;
  sizeLabel: string;
  imagePath: string | null;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface OrderEvent {
  status: OrderStatus;
  note: string | null;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerEmail: string;
  status: OrderStatus;
  subtotalPaise: number;
  shippingPaise: number;
  discountPaise: number;
  totalPaise: number;
  shippingAddress: ShippingAddress;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paidAt: string | null;
  invoiceNumber: string | null;
  courier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  needsAttention: boolean;
  createdAt: string;
  items: OrderItem[];
  events: OrderEvent[];
}

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  isAdmin: boolean;
}
