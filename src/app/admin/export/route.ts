import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const cell = (v: unknown) => {
  const s = String(v ?? "");
  // Quote, and stop spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** CSV downloads for admins: ?type=waitlist&product=… or ?type=subscribers */
export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user?.isAdmin) return NextResponse.json({ error: "Admins only" }, { status: 403 });
  const supabase = await createClient();
  const type = req.nextUrl.searchParams.get("type");
  let rows: string[][] = [];
  let name = "export.csv";

  if (type === "waitlist") {
    const product = req.nextUrl.searchParams.get("product") ?? "";
    const { data: p } = await supabase.from("products").select("slug").eq("id", product).maybeSingle();
    const { data } = await supabase.from("waitlist_entries").select("email, created_at, notified_at").eq("product_id", product).order("created_at");
    rows = [["email", "joined", "told"], ...((data ?? []) as { email: string; created_at: string; notified_at: string | null }[]).map((r) => [r.email, r.created_at, r.notified_at ?? ""])];
    name = `waitlist-${(p?.slug as string) ?? "product"}.csv`;
  } else if (type === "subscribers") {
    const { data } = await supabase.from("drop_subscribers").select("contact, created_at").order("created_at");
    rows = [["contact", "joined"], ...((data ?? []) as { contact: string; created_at: string }[]).map((r) => [r.contact, r.created_at])];
    name = "drop-signups.csv";
  } else {
    return NextResponse.json({ error: "Unknown export" }, { status: 400 });
  }

  const body = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  return new NextResponse(body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
  });
}
