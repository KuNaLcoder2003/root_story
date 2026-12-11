"use client";

import { useRef, useState, useTransition, type ChangeEvent, type DragEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deleteProductAction, saveProductAction } from "@/app/admin/actions";
import { Alert, SelectField, TextArea, TextField } from "@/components/ui";
import { ProductStatusBadge } from "./ProductTable";
import { getPublicEnv } from "@/lib/env";
import { checkImageFile, PRODUCT_BUCKET, resolveImageUrl, storagePathFor } from "@/lib/images";
import { CATEGORY_LABEL, STATUS_LABEL, TONE_LABEL } from "@/lib/products";
import { slugify } from "@/lib/slug";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, PRODUCT_STATUSES, TONES, type ProductStatus } from "@/lib/types";
import type { AdminProduct } from "@/lib/data/admin";

type Values = Record<string, string>;
interface Img {
  path: string;
  alt: string;
}

const STATUS_HELP: Record<ProductStatus, string> = {
  draft: "Hidden from the site. Use while you're still working on it.",
  waitlist: "Shows on the site as Coming soon; people can join the waitlist but not buy.",
  live: "On sale.",
  archived: "Hidden from the site, kept for order history.",
};

function initialValues(p?: AdminProduct): Values {
  return {
    name: p?.name ?? "",
    slug: p?.slug ?? "",
    category: p?.category ?? "edamame",
    status: p?.status ?? "draft",
    tag: p?.tag ?? "",
    tone: p?.tone ?? "green",
    note: p?.note ?? "",
    description: p?.description ?? "",
    sizeLabel: p?.sizeLabel ?? "",
    packCount: String(p?.packCount ?? 2),
    pricePaise: p ? String(p.pricePaise / 100) : "",
    compareAtPaise: p?.compareAtPaise ? String(p.compareAtPaise / 100) : "",
    stock: p ? String(p.stock) : "0",
    rating: p?.rating != null ? String(p.rating) : "",
    ingredients: p?.ingredients ?? "",
    launchAt: p?.launchAt ? p.launchAt.slice(0, 10) : "",
    sortOrder: p ? String(p.sortOrder) : "0",
  };
}

export function ProductEditor({ product }: { product?: AdminProduct }) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(() => initialValues(product));
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [facts, setFacts] = useState<[string, string][]>(product?.facts ?? []);
  const [images, setImages] = useState<Img[]>(product?.imagePaths ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [uploading, setUploading] = useState(0);
  const [over, setOver] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const supabaseUrl = getPublicEnv().supabaseUrl;

  const set = (k: string) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const v = e.target.value;
    setValues((s) => ({ ...s, [k]: v, ...(k === "name" && !slugTouched ? { slug: slugify(v) } : {}) }));
    if (k === "slug") setSlugTouched(true);
  };

  const upload = async (files: FileList | File[]) => {
    const list = [...files];
    if (!list.length) return;
    const supabase = createClient();
    setBanner(null);
    for (const file of list) {
      const problem = checkImageFile(file);
      if (problem) {
        setBanner({ tone: "error", text: `${file.name}: ${problem}` });
        continue;
      }
      setUploading((n) => n + 1);
      const path = storagePathFor(product?.id ?? "new", file.name, crypto.randomUUID());
      const { error } = await supabase.storage.from(PRODUCT_BUCKET).upload(path, file, { cacheControl: "31536000", contentType: file.type, upsert: false });
      setUploading((n) => n - 1);
      if (error) setBanner({ tone: "error", text: `${file.name}: ${error.message}` });
      else setImages((imgs) => [...imgs, { path, alt: values.name }]);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    upload(e.dataTransfer.files);
  };

  const move = (i: number, d: -1 | 1) =>
    setImages((imgs) => {
      const n = [...imgs];
      const j = i + d;
      if (j < 0 || j >= n.length) return imgs;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  const save = () =>
    start(async () => {
      setBanner(null);
      setErrors({});
      const r = await saveProductAction(product?.id ?? null, { ...values, facts: facts.filter(([k, v]) => k.trim() && v.trim()) }, images);
      if (r.fieldErrors) setErrors(r.fieldErrors);
      if (r.error) {
        setBanner({ tone: "error", text: r.error });
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setBanner({ tone: "ok", text: "Saved." });
      if (!product && r.id) router.replace(`/admin/products/${r.id}?saved=1`);
      else router.refresh();
    });

  const remove = () => {
    if (!product || !window.confirm(`Delete ${product.name}? This can't be undone.`)) return;
    start(async () => {
      const r = await deleteProductAction(product.id);
      if (r.error) setBanner({ tone: "error", text: r.error });
      else router.push("/admin/products");
    });
  };

  const status = values.status as ProductStatus;

  return (
    <form
      className="rs-split-2"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      noValidate
    >
      <div>
        {banner && (
          <div style={{ marginBottom: 16 }}>
            <Alert tone={banner.tone}>{banner.text}</Alert>
          </div>
        )}
        <section className="rs-sheet rs-form">
          <h2>Basics</h2>
          <TextField label="Name" name="name" value={values.name} onChange={set("name")} error={errors.name} required />
          <TextField
            label="Web address"
            name="slug"
            value={values.slug}
            onChange={set("slug")}
            error={errors.slug}
            hint={<>therootstory.in/products/{values.slug || "…"}</>}
          />
          <div className="rs-form-row">
            <SelectField label="Category" name="category" value={values.category} onChange={set("category")} options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))} />
            <SelectField label="Colour" name="tone" value={values.tone} onChange={set("tone")} options={TONES.map((t) => ({ value: t, label: TONE_LABEL[t] }))} />
          </div>
          <div className="rs-form-row">
            <TextField label="Tag on the card" name="tag" value={values.tag} onChange={set("tag")} error={errors.tag} hint="The flavour name on the pack: Masala, Leaf on Fire…" />
            <TextField label="Pack size" name="sizeLabel" value={values.sizeLabel} onChange={set("sizeLabel")} error={errors.sizeLabel} hint="Pack of 3 · 300g, 2 packs · 200g…" />
          </div>
          <TextField
            label="Packs in this option"
            name="packCount"
            inputMode="numeric"
            value={values.packCount}
            onChange={set("packCount")}
            error={errors.packCount}
            hint="How many 100g packs it holds. Snacks with the same name, tag and category show as one card with a Pack of 2 / 3 / 4 picker."
          />
          <TextField label="One-line description" name="note" value={values.note} onChange={set("note")} error={errors.note} hint="Shown on the product card" />
          <TextArea label="Full description" name="description" value={values.description} onChange={set("description")} error={errors.description} rows={4} />
        </section>

        <section className="rs-sheet rs-form">
          <h2>Photos</h2>
          {images.length > 0 && (
            <div className="rs-image-grid">
              {images.map((img, i) => (
                <div key={img.path + i} className="rs-image-tile">
                  <img src={resolveImageUrl(img.path, supabaseUrl) ?? ""} alt="" />
                  <input
                    className="rs-input"
                    aria-label={`Alt text for photo ${i + 1}`}
                    placeholder="Describe the photo"
                    value={img.alt}
                    onChange={(e) => setImages((imgs) => imgs.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
                  />
                  <div className="rs-image-tile-actions">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier">
                      ←
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label="Move later">
                      →
                    </button>
                    <button type="button" onClick={() => setImages((imgs) => imgs.filter((_, j) => j !== i))} aria-label="Remove photo">
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <label
            className={`rs-dropzone${over ? " is-over" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={onDrop}
          >
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={(e) => e.target.files && upload(e.target.files)} />
            <span>{uploading ? `Uploading ${uploading}…` : "Drop photos here or click to upload"}</span>
            <span style={{ fontWeight: 500, fontSize: 13 }}>JPG, PNG, WebP or AVIF, up to 5 MB. The first photo is the main one.</span>
          </label>
          <div className="rs-field-inline">
            <input className="rs-input" placeholder="…or paste an image link (https://)" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} aria-label="Image link" />
            <button
              type="button"
              className="rs-btn rs-btn-quiet rs-btn-sm"
              onClick={() => {
                if (!/^https?:\/\//i.test(urlInput.trim())) return setBanner({ tone: "error", text: "Image links must start with https://" });
                setImages((imgs) => [...imgs, { path: urlInput.trim(), alt: values.name }]);
                setUrlInput("");
              }}
            >
              ADD LINK
            </button>
          </div>
        </section>

        <section className="rs-sheet rs-form">
          <h2>Back of the pack</h2>
          <TextArea label="Ingredients" name="ingredients" value={values.ingredients} onChange={set("ingredients")} error={errors.ingredients} rows={3} />
          <div className="rs-field">
            <label>Facts (shown as a list)</label>
            <div className="rs-facts-editor">
              {facts.map(([k, v], i) => (
                <div key={i}>
                  <input className="rs-input" aria-label={`Fact ${i + 1} label`} placeholder="Palm oil" value={k} onChange={(e) => setFacts((f) => f.map((x, j) => (j === i ? [e.target.value, x[1]] : x)))} />
                  <input className="rs-input" aria-label={`Fact ${i + 1} value`} placeholder="None" value={v} onChange={(e) => setFacts((f) => f.map((x, j) => (j === i ? [x[0], e.target.value] : x)))} />
                  <button type="button" className="rs-btn rs-btn-quiet rs-btn-sm" onClick={() => setFacts((f) => f.filter((_, j) => j !== i))} aria-label={`Remove fact ${i + 1}`}>
                    ✕
                  </button>
                </div>
              ))}
            </div>
            {facts.length < 8 && (
              <button type="button" className="rs-text-btn" onClick={() => setFacts((f) => [...f, ["", ""]])}>
                + Add a fact
              </button>
            )}
            {errors.facts && <p className="rs-field-error">{errors.facts}</p>}
          </div>
        </section>
      </div>

      <aside className="rs-sticky">
        <section className="rs-sheet rs-form">
          <h2>Status</h2>
          <SelectField
            label="Where it shows"
            name="status"
            value={values.status}
            onChange={set("status")}
            options={PRODUCT_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))}
          />
          <p className="rs-hint" style={{ marginTop: -8 }}>
            {STATUS_HELP[status]}
          </p>
          {status === "waitlist" && (
            <TextField label="Expected launch (optional)" name="launchAt" type="date" value={values.launchAt} onChange={set("launchAt")} error={errors.launchAt} />
          )}
        </section>

        <section className="rs-sheet rs-form">
          <h2>Price and stock</h2>
          <div className="rs-form-row">
            <TextField label="Price (₹)" name="pricePaise" inputMode="decimal" value={values.pricePaise} onChange={set("pricePaise")} error={errors.pricePaise} required />
            <TextField label="Was (₹, optional)" name="compareAtPaise" inputMode="decimal" value={values.compareAtPaise} onChange={set("compareAtPaise")} error={errors.compareAtPaise} />
          </div>
          <div className="rs-form-row">
            <TextField label="In stock" name="stock" inputMode="numeric" value={values.stock} onChange={set("stock")} error={errors.stock} />
            <TextField label="Sort order" name="sortOrder" inputMode="numeric" value={values.sortOrder} onChange={set("sortOrder")} error={errors.sortOrder} hint="Lower shows first" />
          </div>
          <TextField label="Rating (optional, 0–5)" name="rating" inputMode="decimal" value={values.rating} onChange={set("rating")} error={errors.rating} hint="Only from verified reviews" />
        </section>

        <section className="rs-sheet rs-form">
          <button type="submit" className="rs-btn" disabled={pending || uploading > 0}>
            {pending ? "SAVING…" : product ? "SAVE CHANGES" : "CREATE PRODUCT"}
          </button>
          {product && (
            <>
              <p style={{ margin: 0, display: "flex", gap: 8, alignItems: "center" }}>
                Now: <ProductStatusBadge status={product.status} />
              </p>
              {(product.status === "live" || product.status === "waitlist") && (
                <Link href={`/products/${product.slug}`} className="rs-link" target="_blank">
                  VIEW ON SITE ↗
                </Link>
              )}
              <button type="button" className="rs-btn rs-btn-danger" onClick={remove} disabled={pending}>
                DELETE
              </button>
            </>
          )}
        </section>
      </aside>
    </form>
  );
}
