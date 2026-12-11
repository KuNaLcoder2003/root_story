import { z } from "zod";
import { MAX_LINES, MAX_QTY_PER_LINE } from "./pricing";
import { CATEGORIES, ORDER_STATUSES, PRODUCT_STATUSES, TONES } from "./types";
import { INDIAN_STATES } from "./indian-states";

/* All input validation. Server actions and API routes parse with these;
   forms reuse them so messages match. */

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=[6-9]\d{9}$)/, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number"));

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .optional()
    .transform((v) => (v ? v : null));

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use at most 72 characters")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/\d/, "Include at least one number");

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(120),
  email: emailSchema,
  password: passwordSchema,
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1, "Give it a name, like Home").max(40),
  fullName: z.string().trim().min(2, "Enter the receiver's name").max(120),
  phone,
  line1: z.string().trim().min(3, "Enter house and street").max(200),
  line2: optionalText(200),
  landmark: optionalText(120),
  city: z.string().trim().min(2, "Enter a city").max(80),
  state: z.enum(INDIAN_STATES, { error: "Choose a state" }),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit pincode"),
  isDefault: z.boolean().default(false),
});
export type AddressInput = z.infer<typeof addressSchema>;

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(120),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined))
    .pipe(phone.optional())
    .transform((v) => v ?? null),
  marketingOptIn: z.boolean().default(false),
});

export const checkoutSchema = z.object({
  addressId: z.uuid("Choose a delivery address"),
  items: z
    .array(
      z.object({
        productId: z.uuid(),
        quantity: z.number().int().min(1).max(MAX_QTY_PER_LINE),
      }),
    )
    .min(1, "Your jhola is empty")
    .max(MAX_LINES),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1).max(64),
  razorpay_payment_id: z.string().min(1).max(64),
  razorpay_signature: z.string().min(1).max(256),
});

export const waitlistSchema = z.object({
  productId: z.uuid(),
  email: emailSchema,
});

export const trackSchema = z.object({
  orderNumber: z.string().trim().min(4, "Enter your order number").max(40),
  email: emailSchema,
});

const rupees = z.coerce
  .number({ error: "Enter a price in rupees" })
  .positive("Price must be more than zero")
  .max(100000, "That price looks too high")
  .transform((v) => Math.round(v * 100));

export const productSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes"),
  category: z.enum(CATEGORIES),
  status: z.enum(PRODUCT_STATUSES),
  tag: z.string().trim().max(40).default(""),
  tone: z.enum(TONES).default("green"),
  note: z.string().trim().max(240).default(""),
  description: z.string().trim().max(4000).default(""),
  sizeLabel: z.string().trim().max(40).default(""),
  packCount: z.coerce.number().int("Packs must be a whole number").min(1, "At least 1 pack").max(12, "Up to 12 packs").default(1),
  pricePaise: rupees,
  compareAtPaise: z.union([z.literal("").transform(() => null), rupees]).nullable().default(null),
  stock: z.coerce.number().int("Stock must be a whole number").min(0).max(100000),
  rating: z.union([z.literal("").transform(() => null), z.coerce.number().min(0).max(5)]).nullable().default(null),
  ingredients: z.string().trim().max(1000).default(""),
  facts: z
    .array(z.tuple([z.string().trim().min(1).max(40), z.string().trim().min(1).max(80)]))
    .max(8)
    .default([]),
  launchAt: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? new Date(v).toISOString() : null)),
  sortOrder: z.coerce.number().int().min(0).max(10000).default(0),
});
export type ProductInput = z.infer<typeof productSchema>;

export const orderStatusUpdateSchema = z.object({
  orderId: z.uuid(),
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(500).optional(),
  courier: z.string().trim().max(60).optional(),
  trackingNumber: z.string().trim().max(60).optional(),
  trackingUrl: z.union([z.literal(""), z.url("Enter a full link starting with https://")]).optional(),
});

/** Turns zod issues into { field: "first message" } for forms */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
