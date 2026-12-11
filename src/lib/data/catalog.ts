import { cache } from "react";
import { getPublicEnv, isSupabaseConfigured } from "../env";
import { demoCatalog, mapProductRow, PRODUCT_SELECT, sortProducts, type ProductRow } from "../products";
import { createClient } from "../supabase/server";
import type { Product } from "../types";

/** Live and coming-soon products for the shop (RLS hides drafts) */
export const getShopProducts = cache(async (): Promise<Product[]> => {
  if (!isSupabaseConfigured()) return sortProducts(demoCatalog().filter((p) => p.status === "live" || p.status === "waitlist"));
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .in("status", ["live", "waitlist"])
    .order("sort_order");
  if (error) {
    console.error(
      `getShopProducts: ${error.message}. Check NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local and that every file in supabase/migrations (0001 to 0003) and supabase/seed.sql have been run.`,
    );
    return [];
  }
  const url = getPublicEnv().supabaseUrl;
  return sortProducts((data as unknown as ProductRow[]).map((r) => mapProductRow(r, url)));
});

export const getProductBySlug = cache(async (slug: string): Promise<Product | null> => {
  const all = await getShopProducts();
  return all.find((p) => p.slug === slug) ?? null;
});