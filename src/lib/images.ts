/* Product image paths can be a full URL, a site path (/images/x.svg) or
   a path inside the Supabase "product-images" bucket. */

export const PRODUCT_BUCKET = "product-images";

export function resolveImageUrl(path: string | null | undefined, supabaseUrl: string): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path) || path.startsWith("/")) return path;
  if (!supabaseUrl) return null;
  const clean = path.replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/");
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${PRODUCT_BUCKET}/${clean}`;
}

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function checkImageFile(file: { type: string; size: number }): string | null {
  if (!ALLOWED.has(file.type)) return "Use a JPG, PNG, WebP or AVIF image";
  if (file.size > MAX_IMAGE_BYTES) return "Images must be under 5 MB";
  return null;
}

export function storagePathFor(productId: string, fileName: string, id: string): string {
  const ext = (fileName.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  return `${productId}/${id}.${ext}`;
}
