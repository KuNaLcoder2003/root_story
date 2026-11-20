"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { importProductsAction } from "@/app/admin/actions";
import { Alert, SelectField } from "@/components/ui";
import { parseProductCsv } from "@/lib/csv";
import { formatRupees } from "@/lib/money";
import { CATEGORY_LABEL, STATUS_LABEL } from "@/lib/products";
import type { ProductStatus } from "@/lib/types";

export function ImportClient({ template, columns }: { template: string; columns: string[] }) {
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState("");
  const [status, setStatus] = useState<ProductStatus>("waitlist");
  const [result, setResult] = useState<{ ok?: boolean; created?: number; error?: string; rowErrors?: { line: number; message: string }[] } | null>(null);
  const [pending, start] = useTransition();

  const preview = useMemo(() => (csv.trim() ? parseProductCsv(csv, status) : null), [csv, status]);
  const templateHref = `data:text/csv;charset=utf-8,${encodeURIComponent(template)}`;

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 2_000_000) return setResult({ error: "That file is too big (2 MB max)." });
    setFileName(f.name);
    setResult(null);
    setCsv(await f.text());
  };

  const run = () =>
    start(async () => {
      const r = await importProductsAction(csv, status);
      setResult(r);
      if (r.ok) {
        setCsv("");
        setFileName("");
      }
    });

  return (
    <div className="rs-split-2">
      <div>
        <section className="rs-sheet rs-form">
          <h2>1. Your file</h2>
          <p style={{ margin: 0 }}>
            Columns: <span className="rs-code">{columns.join(", ")}</span>. Only <strong>name</strong>, <strong>category</strong> and <strong>price</strong> are
            required. Categories: {Object.keys(CATEGORY_LABEL).join(", ")}. Facts look like <span className="rs-code">Palm oil: None; Made in: Jaipur</span>.
          </p>
          <a href={templateHref} download="root-story-products-template.csv" className="rs-link">
            DOWNLOAD THE TEMPLATE ↓
          </a>
          <label className="rs-dropzone">
            <input type="file" accept=".csv,text/csv" onChange={(e) => onFile(e.target.files?.[0])} />
            <span>{fileName || "Choose a .csv file"}</span>
            <span style={{ fontWeight: 500, fontSize: 13 }}>Export from Excel or Google Sheets as CSV (UTF-8)</span>
          </label>
          <details>
            <summary style={{ cursor: "pointer", fontWeight: 700 }}>…or paste CSV text</summary>
            <textarea className="rs-input rs-textarea rs-code" rows={8} value={csv} onChange={(e) => setCsv(e.target.value)} aria-label="CSV text" style={{ marginTop: 10 }} />
          </details>
        </section>

        {preview && (
          <section className="rs-sheet">
            <h2>2. Check the rows</h2>
            {preview.errors.length > 0 && (
              <div className="rs-csv-errors" style={{ marginBottom: 14 }}>
                <Alert tone="warn">
                  {preview.errors.length} {preview.errors.length === 1 ? "row has a problem and will be skipped" : "rows have problems and will be skipped"}:
                  <ul>
                    {preview.errors.map((e, i) => (
                      <li key={i}>
                        Line {e.line}: {e.message}
                      </li>
                    ))}
                  </ul>
                </Alert>
              </div>
            )}
            {preview.rows.length > 0 && (
              <div className="rs-table-wrap">
                <table className="rs-table">
                  <thead>
                    <tr>
                      <th>Line</th>
                      <th>Name</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th className="rs-num">Price</th>
                      <th className="rs-num">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((r) => (
                      <tr key={r.line}>
                        <td>{r.line}</td>
                        <td>
                          {r.product.name}
                          <br />
                          <span className="rs-code" style={{ color: "var(--ink-soft)" }}>
                            {r.product.slug}
                          </span>
                        </td>
                        <td>{CATEGORY_LABEL[r.product.category]}</td>
                        <td>{STATUS_LABEL[r.product.status]}</td>
                        <td className="rs-num">{formatRupees(r.product.pricePaise)}</td>
                        <td className="rs-num">{r.product.stock}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>

      <aside className="rs-sticky">
        <section className="rs-sheet rs-form">
          <h2>3. Import</h2>
          <SelectField
            label="Status for rows without one"
            name="defaultStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProductStatus)}
            options={[
              { value: "waitlist", label: "Coming soon (waitlist)" },
              { value: "draft", label: "Draft (hidden)" },
              { value: "live", label: "Live (on sale)" },
            ]}
          />
          {result?.error && <Alert tone="error">{result.error}</Alert>}
          {result?.ok && (
            <Alert tone="ok">
              Imported {result.created} {result.created === 1 ? "product" : "products"}.{" "}
              {result.rowErrors?.length ? `${result.rowErrors.length} skipped.` : ""} <Link href="/admin/products">See products</Link>
            </Alert>
          )}
          <button type="button" className="rs-btn" onClick={run} disabled={pending || !preview?.rows.length}>
            {pending ? "IMPORTING…" : `IMPORT ${preview?.rows.length ?? 0} ${preview?.rows.length === 1 ? "PRODUCT" : "PRODUCTS"}`}
          </button>
          <p className="rs-hint" style={{ margin: 0 }}>
            Rows whose web address (slug) already exists are skipped, never overwritten. Add photos afterwards in each product, or include an image_url.
          </p>
        </section>
      </aside>
    </div>
  );
}
