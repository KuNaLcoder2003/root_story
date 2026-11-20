import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

// Prices, stock and sessions change constantly: always render fresh
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · The Root Story" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/login?next=/admin");
  const admin = await requireAdmin();
  const supabase = await createClient();
  const [toPack, waiting, attention] = await Promise.all([
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "paid"),
    supabase.from("waitlist_entries").select("id", { count: "exact", head: true }).is("notified_at", null),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("needs_attention", true),
  ]);
  return (
    <div className="rs-admin">
      <AdminNav counts={{ toPack: toPack.count ?? 0, waiting: waiting.count ?? 0, attention: attention.count ?? 0 }} email={admin.email} />
      <main className="rs-admin-main" id="main">
        {children}
      </main>
    </div>
  );
}
