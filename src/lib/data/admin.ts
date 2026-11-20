import { getPublicEnv } from "../env";
import { mapOrderRow, ORDER_SELECT, type OrderRow } from "../mappers";
import { mapProductRow, PRODUCT_SELECT, sortProducts, type ProductRow } from "../products";
import { createClient } from "../supabase/server";
import type { Order, OrderStatus, Product, ProductStatus } from "../types";

/* Admin reads. They run as the signed-in admin, so row level security
   (is_admin()) is what grants access — not just the page guard. */

export interface AdminProduct extends Product {
  imagePaths: { path: string; alt: string }[];
}

function toAdminProduct(row: ProductRow): AdminProduct {
  const base = getPublicEnv().supabaseUrl;
  return {
    ...mapProductRow(row, base),
    imagePaths: [...(row.product_images ?? [])].sort((a, b) => a.position - b.position).map((i) => ({ path: i.path, alt: i.alt })),
  };
}

export async function listProducts(filter: { status?: ProductStatus; q?: string } = {}): Promise<AdminProduct[]> {
  const supabase = await createClient();
  let query = supabase.from("products").select(PRODUCT_SELECT).order("updated_at", { ascending: false }).limit(500);
  if (filter.status) query = query.eq("status", filter.status);
  if (filter.q) query = query.ilike("name", `%${filter.q.replace(/[%_]/g, "")}%`);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return sortProducts((data as unknown as ProductRow[]).map(toAdminProduct)) as AdminProduct[];
}

export async function getProductForAdmin(id: string): Promise<AdminProduct | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("products").select(PRODUCT_SELECT).eq("id", id).maybeSingle();
  return data ? toAdminProduct(data as unknown as ProductRow) : null;
}

export async function productStatusCounts(): Promise<Record<ProductStatus | "all", number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("status");
  const counts = { all: 0, draft: 0, waitlist: 0, live: 0, archived: 0 };
  for (const r of (data ?? []) as { status: ProductStatus }[]) {
    counts[r.status]++;
    counts.all++;
  }
  return counts;
}

export async function listOrders(filter: { status?: OrderStatus | "attention"; q?: string; page?: number } = {}): Promise<{ orders: Order[]; total: number }> {
  const supabase = await createClient();
  const pageSize = 40;
  const page = Math.max(1, filter.page ?? 1);
  let query = supabase
    .from("orders")
    .select(ORDER_SELECT, { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (filter.status === "attention") query = query.eq("needs_attention", true);
  else if (filter.status) query = query.eq("status", filter.status);
  if (filter.q) {
    const q = filter.q.replace(/[%_,()]/g, "").trim();
    if (q) query = query.or(`order_number.ilike.%${q}%,customer_email.ilike.%${q}%`);
  }
  const { data, error, count } = await query;
  if (error) throw new Error(error.message);
  return { orders: (data as unknown as OrderRow[]).map(mapOrderRow), total: count ?? 0 };
}

export async function getOrderForAdmin(id: string): Promise<Order | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle();
  return data ? mapOrderRow(data as unknown as OrderRow) : null;
}

export async function getDashboard() {
  const supabase = await createClient();
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const [toPack, inTransit, attention, paid30, products, waitlist, subscribers, recent] = await Promise.all([
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "paid"),
    supabase.from("orders").select("id", { count: "exact", head: true }).in("status", ["packed", "shipped", "out_for_delivery"]),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("needs_attention", true),
    supabase.from("orders").select("total_paise").gte("paid_at", since).not("status", "in", "(cancelled,refunded)").limit(5000),
    supabase.from("products").select("id, name, status, stock, category"),
    supabase.from("waitlist_entries").select("id", { count: "exact", head: true }).is("notified_at", null),
    supabase.from("drop_subscribers").select("id", { count: "exact", head: true }),
    supabase.from("orders").select(ORDER_SELECT).order("created_at", { ascending: false }).limit(8),
  ]);
  const prods = (products.data ?? []) as { id: string; name: string; status: ProductStatus; stock: number }[];
  return {
    toPack: toPack.count ?? 0,
    inTransit: inTransit.count ?? 0,
    attention: attention.count ?? 0,
    revenue30Paise: ((paid30.data ?? []) as { total_paise: number }[]).reduce((s, r) => s + r.total_paise, 0),
    orders30: (paid30.data ?? []).length,
    liveProducts: prods.filter((p) => p.status === "live").length,
    waitlistProducts: prods.filter((p) => p.status === "waitlist").length,
    drafts: prods.filter((p) => p.status === "draft").length,
    lowStock: prods.filter((p) => p.status === "live" && p.stock <= 10).sort((a, b) => a.stock - b.stock),
    waitingPeople: waitlist.count ?? 0,
    subscribers: subscribers.count ?? 0,
    recent: ((recent.data ?? []) as unknown as OrderRow[]).map(mapOrderRow),
  };
}

export async function getWaitlist() {
  const supabase = await createClient();
  const [{ data: products }, { data: entries }] = await Promise.all([
    supabase.from("products").select(PRODUCT_SELECT).eq("status", "waitlist").order("launch_at", { nullsFirst: false }),
    supabase.from("waitlist_entries").select("id, product_id, email, notified_at, created_at").order("created_at", { ascending: false }).limit(5000),
  ]);
  const rows = (entries ?? []) as { id: string; product_id: string; email: string; notified_at: string | null; created_at: string }[];
  return ((products ?? []) as unknown as ProductRow[]).map(toAdminProduct).map((p) => {
    const mine = rows.filter((e) => e.product_id === p.id);
    return { product: p, entries: mine, waiting: mine.filter((e) => !e.notified_at).length };
  });
}
