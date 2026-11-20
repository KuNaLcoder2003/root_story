"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setProductsStatusAction } from "@/app/admin/actions";
import { Alert, Badge, EmptyState } from "@/components/ui";
import type { AdminProduct } from "@/lib/data/admin";
import { formatRupees } from "@/lib/money";
import { CATEGORY_LABEL, STATUS_LABEL } from "@/lib/products";
import { PRODUCT_STATUSES, type ProductStatus } from "@/lib/types";

const TONE: Record<ProductStatus, "good" | "info" | "neutral" | "warn"> = { live: "good", waitlist: "info", draft: "neutral", archived: "warn" };

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return <Badge tone={TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

export function ProductTable({ products }: { products: AdminProduct[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [target, setTarget] = useState<ProductStatus>("live");
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const allOn = products.length > 0 && selected.size === products.length;

  const apply = () =>
    start(async () => {
      const r = await setProductsStatusAction([...selected], target);
      setMsg(r.error ? { tone: "error", text: r.error } : { tone: "ok", text: `${selected.size} moved to ${STATUS_LABEL[target]}` });
      if (!r.error) setSelected(new Set());
      router.refresh();
    });

  if (products.length === 0) {
    return (
      <EmptyState title="No products here">
        <Link href="/admin/products/new" className="rs-btn">
          ADD ONE
        </Link>
      </EmptyState>
    );
  }

  return (
    <section className="rs-sheet">
      {msg && (
        <div style={{ marginBottom: 12 }}>
          <Alert tone={msg.tone}>{msg.text}</Alert>
        </div>
      )}
      {selected.size > 0 && (
        <div className="rs-bulkbar" role="region" aria-label="Bulk actions">
          <span>{selected.size} selected</span>
          <label className="rs-sr" htmlFor="bulk-status">
            Move to
          </label>
          <select id="bulk-status" className="rs-input rs-select" value={target} onChange={(e) => setTarget(e.target.value as ProductStatus)}>
            {PRODUCT_STATUSES.map((s) => (
              <option key={s} value={s}>
                Move to {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          <button type="button" className="rs-btn rs-btn-sm" onClick={apply} disabled={pending}>
            {pending ? "APPLYING…" : "APPLY"}
          </button>
          <button type="button" className="rs-text-btn" onClick={() => setSelected(new Set())}>
            Clear
          </button>
        </div>
      )}
      <div className="rs-table-wrap">
        <table className="rs-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={allOn}
                  onChange={() => setSelected(allOn ? new Set() : new Set(products.map((p) => p.id)))}
                />
              </th>
              <th>Product</th>
              <th>Category</th>
              <th>Status</th>
              <th className="rs-num">Price</th>
              <th className="rs-num">Stock</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>
                  <input type="checkbox" aria-label={`Select ${p.name}`} checked={selected.has(p.id)} onChange={() => toggle(p.id)} />
                </td>
                <td>
                  <div className="rs-cell-product">
                    <span className="rs-thumb">{p.images[0] && <img src={p.images[0].url} alt="" />}</span>
                    <span>
                      <Link href={`/admin/products/${p.id}`}>{p.name}</Link>
                      <br />
                      <span className="rs-code" style={{ color: "var(--ink-soft)" }}>
                        {p.slug}
                      </span>
                    </span>
                  </div>
                </td>
                <td>{CATEGORY_LABEL[p.category]}</td>
                <td>
                  <ProductStatusBadge status={p.status} />
                  {p.status === "waitlist" && p.launchAt && (
                    <div style={{ fontSize: 12, color: "var(--ink-soft)", marginTop: 4 }}>
                      ~{new Date(p.launchAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </div>
                  )}
                </td>
                <td className="rs-num">{formatRupees(p.pricePaise)}</td>
                <td className={`rs-num${p.stock <= 0 && p.status === "live" ? " rs-attention" : ""}`}>{p.stock}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
