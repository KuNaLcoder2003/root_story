import type { ReactNode } from "react";
import { Header } from "@/components/landing/Header";
import { Footer } from "@/components/landing/Footer";
import { ScrollProgress } from "@/components/ScrollProgress";
import { CatalogBridge } from "@/components/store";
import { getSessionUser } from "@/lib/auth";
import { getShopProducts } from "@/lib/data/catalog";
import { isSupabaseConfigured } from "@/lib/env";
import { groupFamilies, isSnack } from "@/lib/products";

// Prices, stock and sessions change constantly: always render fresh
export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const [user, products] = await Promise.all([getSessionUser(), getShopProducts()]);
  const live = products.filter((p) => p.status === "live" && (isSnack(p.category) || p.category === "box"));
  const shopLinks = groupFamilies(live).map(({ lead: p }) => ({ label: p.tag && p.category !== "box" ? `${p.name} · ${p.tag}` : p.name, href: `/products/${p.slug}` }));
  return (
    <>
      <a className="rs-skip" href="#main">
        Skip to content
      </a>
      <ScrollProgress />
      {!isSupabaseConfigured() && (
        <div className="rs-demo-bar" role="note">
          Demo mode: add your Supabase keys to <code>.env.local</code> to switch on accounts, checkout and the admin panel.
        </div>
      )}
      <CatalogBridge products={live} />
      <Header user={user} />
      <main id="main">{children}</main>
      <Footer shopLinks={shopLinks} />
    </>
  );
}
