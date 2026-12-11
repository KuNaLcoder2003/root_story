"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { parseProductCsv } from "@/lib/csv";
import { createClient } from "@/lib/supabase/server";
import { PRODUCT_STATUSES, type ProductStatus } from "@/lib/types";
import { fieldErrors, orderStatusUpdateSchema, productSchema, type ProductInput } from "@/lib/validation";

/* Every action re-checks admin rights, and the database checks again (RLS). */

export interface ActionResult {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  id?: string;
  message?: string;
}

function toRow(p: ProductInput) {
  return {
    name: p.name,
    slug: p.slug,
    category: p.category,
    status: p.status,
    tag: p.tag,
    tone: p.tone,
    note: p.note,
    description: p.description,
    size_label: p.sizeLabel,
    pack_count: p.packCount,
    price_paise: p.pricePaise,
    compare_at_paise: p.compareAtPaise,
    stock: p.stock,
    rating: p.rating,
    ingredients: p.ingredients,
    facts: p.facts,
    launch_at: p.launchAt,
    sort_order: p.sortOrder,
  };
}

function revalidateShop(slug?: string) {
  revalidatePath("/");
  if (slug) revalidatePath(`/products/${slug}`);
  revalidatePath("/admin", "layout");
}

const imagesSchema = z
  .array(z.object({ path: z.string().trim().min(1).max(500), alt: z.string().trim().max(200).default("") }))
  .max(12, "Up to 12 photos per product");

export async function saveProductAction(id: string | null, values: Record<string, unknown>, images: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = productSchema.safeParse(values);
  if (!parsed.success) return { error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const imgs = imagesSchema.safeParse(images);
  if (!imgs.success) return { error: imgs.error.issues[0].message };

  const supabase = await createClient();
  const row = toRow(parsed.data);
  const { data, error } = id
    ? await supabase.from("products").update(row).eq("id", id).select("id, slug").single()
    : await supabase.from("products").insert(row).select("id, slug").single();
  if (error || !data) {
    if (error?.code === "23505") return { error: "That slug is already used by another product.", fieldErrors: { slug: "Already used" } };
    return { error: error?.message ?? "Couldn't save the product." };
  }

  const { error: delErr } = await supabase.from("product_images").delete().eq("product_id", data.id);
  if (delErr) return { error: "Saved, but couldn't update photos: " + delErr.message, id: data.id };
  if (imgs.data.length) {
    const { error: imgErr } = await supabase
      .from("product_images")
      .insert(imgs.data.map((img, position) => ({ product_id: data.id, path: img.path, alt: img.alt, position })));
    if (imgErr) return { error: "Saved, but couldn't update photos: " + imgErr.message, id: data.id };
  }

  revalidateShop(data.slug as string);
  return { ok: true, id: data.id as string, message: "Saved" };
}

export async function setProductsStatusAction(ids: string[], status: ProductStatus): Promise<ActionResult> {
  await requireAdmin();
  if (!PRODUCT_STATUSES.includes(status)) return { error: "Unknown status" };
  const valid = z.array(z.uuid()).min(1).max(500).safeParse(ids);
  if (!valid.success) return { error: "Choose at least one product" };
  const supabase = await createClient();
  const { error } = await supabase.from("products").update({ status }).in("id", valid.data);
  if (error) return { error: error.message };
  revalidateShop();
  return { ok: true, message: `${valid.data.length} updated` };
}

export async function deleteProductAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { count } = await supabase.from("order_items").select("id", { count: "exact", head: true }).eq("product_id", id);
  if (count) return { error: "This product has orders, so it can't be deleted. Archive it instead." };
  const { data: imgs } = await supabase.from("product_images").select("path").eq("product_id", id);
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) return { error: error.message };
  const storagePaths = ((imgs ?? []) as { path: string }[]).map((i) => i.path).filter((p) => !/^https?:|^\//.test(p));
  if (storagePaths.length) await supabase.storage.from("product-images").remove(storagePaths);
  revalidateShop();
  return { ok: true };
}

export async function importProductsAction(csv: string, defaultStatus: ProductStatus): Promise<ActionResult & { created?: number; rowErrors?: { line: number; message: string }[] }> {
  await requireAdmin();
  if (csv.length > 2_000_000) return { error: "That file is too big (2 MB max)." };
  const { rows, errors } = parseProductCsv(csv, PRODUCT_STATUSES.includes(defaultStatus) ? defaultStatus : "draft");
  if (!rows.length) return { error: "No valid rows to import.", rowErrors: errors };

  const supabase = await createClient();
  const { data: existing } = await supabase.from("products").select("slug").in("slug", rows.map((r) => r.product.slug));
  const taken = new Set(((existing ?? []) as { slug: string }[]).map((e) => e.slug));
  const fresh = rows.filter((r) => {
    if (!taken.has(r.product.slug)) return true;
    errors.push({ line: r.line, message: `A product with slug "${r.product.slug}" already exists` });
    return false;
  });
  if (!fresh.length) return { error: "Every row matches an existing product.", rowErrors: errors.sort((a, b) => a.line - b.line) };

  const { data: inserted, error } = await supabase.from("products").insert(fresh.map((r) => toRow(r.product))).select("id, slug");
  if (error) return { error: error.message, rowErrors: errors };

  const idBySlug = new Map(((inserted ?? []) as { id: string; slug: string }[]).map((p) => [p.slug, p.id]));
  const images = fresh
    .filter((r) => r.imageUrl && idBySlug.has(r.product.slug))
    .map((r) => ({ product_id: idBySlug.get(r.product.slug)!, path: r.imageUrl!, alt: r.product.name, position: 0 }));
  if (images.length) await supabase.from("product_images").insert(images);

  revalidateShop();
  return { ok: true, created: inserted?.length ?? 0, rowErrors: errors.sort((a, b) => a.line - b.line) };
}

export async function launchProductAction(productId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { data: p } = await supabase.from("products").select("stock, slug").eq("id", productId).maybeSingle();
  if (!p) return { error: "Product not found" };
  if ((p.stock as number) <= 0) return { error: "Add stock before launching, or customers will see it as sold out." };
  const { error } = await supabase.from("products").update({ status: "live" }).eq("id", productId);
  if (error) return { error: error.message };
  revalidateShop(p.slug as string);
  return { ok: true, message: "Launched. Export the waitlist to tell everyone it's live." };
}

export async function markWaitlistNotifiedAction(productId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("waitlist_entries").update({ notified_at: new Date().toISOString() }).eq("product_id", productId).is("notified_at", null);
  if (error) return { error: error.message };
  revalidatePath("/admin/waitlist");
  return { ok: true };
}

export async function updateOrderStatusAction(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = orderStatusUpdateSchema.safeParse({
    orderId: fd.get("orderId"),
    status: fd.get("status"),
    note: fd.get("note") || undefined,
    courier: fd.get("courier") || undefined,
    trackingNumber: fd.get("trackingNumber") || undefined,
    trackingUrl: fd.get("trackingUrl") || "",
  });
  if (!parsed.success) return { error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_order_status", {
    p_order_id: d.orderId,
    p_status: d.status,
    p_note: d.note ?? null,
    p_courier: d.courier ?? null,
    p_tracking_number: d.trackingNumber ?? null,
    p_tracking_url: d.trackingUrl || null,
  });
  if (error) return { error: error.message };
  revalidatePath(`/admin/orders/${d.orderId}`);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Order updated" };
}

export async function setAttentionAction(orderId: string, value: boolean): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_attention", { p_order_id: orderId, p_value: value });
  if (error) return { error: error.message };
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin", "layout");
  return { ok: true };
}
