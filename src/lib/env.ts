/* Environment access in one place. Public values are inlined at build
   time, so they must be read as literal process.env.NEXT_PUBLIC_* keys. */

const publicEnv = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  // Supabase now calls this the "publishable" key; older projects call it "anon". Either works.
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "",
};

export function getPublicEnv() {
  return publicEnv;
}

/** Accounts, checkout and admin need Supabase; without it the site runs in demo mode */
export function isSupabaseConfigured(): boolean {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabaseAnonKey);
}

export function isRazorpayConfigured(): boolean {
  const id = publicEnv.razorpayKeyId;
  return Boolean(id && !id.includes("REPLACE_ME") && process.env.RAZORPAY_KEY_SECRET);
}

function rupeesToPaise(value: string | undefined, fallbackRupees: number): number {
  const n = Number(value);
  return Math.round((Number.isFinite(n) && n >= 0 ? n : fallbackRupees) * 100);
}

export function getShippingConfig() {
  return {
    freeDeliveryFromPaise: rupeesToPaise(process.env.FREE_DELIVERY_FROM_RUPEES, 399),
    shippingFeePaise: rupeesToPaise(process.env.SHIPPING_FEE_RUPEES, 49),
  };
}

export function getSellerConfig() {
  const rate = Number(process.env.GST_RATE_PERCENT);
  return {
    name: process.env.SELLER_NAME || "The Root Story",
    gstin: process.env.SELLER_GSTIN || "",
    address: process.env.SELLER_ADDRESS || "Jaipur, Rajasthan",
    state: process.env.SELLER_STATE || "Rajasthan",
    fssai: process.env.SELLER_FSSAI || "",
    gstRatePercent: Number.isFinite(rate) && rate >= 0 ? rate : 5,
  };
}