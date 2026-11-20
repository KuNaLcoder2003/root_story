import type { ReactNode } from "react";
import { Header } from "@/components/landing/Header";
import { Footer } from "@/components/landing/Footer";
import { ScrollProgress } from "@/components/ScrollProgress";
import { getSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";

// Prices, stock and sessions change constantly: always render fresh
export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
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
      <Header user={user} />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
