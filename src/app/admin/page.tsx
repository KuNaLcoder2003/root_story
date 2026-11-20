import Link from "next/link";
import { OrderRows } from "@/components/account/OrderSummaryCard";
import { Alert, EmptyState, PageHead } from "@/components/ui";
import { getDashboard } from "@/lib/data/admin";
import { formatRupees } from "@/lib/money";

export default async function AdminHome() {
  const d = await getDashboard();
  return (
    <>
      <PageHead lines={["Today at", "The Root Story"]}>
        <Link href="/admin/products/new" className="rs-btn">
          NEW PRODUCT
        </Link>
      </PageHead>

      {d.attention > 0 && (
        <div style={{ marginBottom: 18 }}>
          <Alert tone="error">
            {d.attention} {d.attention === 1 ? "order needs" : "orders need"} a look (stock went below zero after payment).{" "}
            <Link href="/admin/orders?status=attention">Review</Link>
          </Alert>
        </div>
      )}

      <div className="rs-stat-row">
        <div className="rs-stat">
          <p>To pack</p>
          <strong>{d.toPack}</strong>
          <Link href="/admin/orders?status=paid">Open orders</Link>
        </div>
        <div className="rs-stat">
          <p>On the way</p>
          <strong>{d.inTransit}</strong>
          <Link href="/admin/orders?status=shipped">Shipped</Link>
        </div>
        <div className="rs-stat">
          <p>Sales, last 30 days</p>
          <strong>{formatRupees(d.revenue30Paise)}</strong>
          <span style={{ fontSize: 14, color: "var(--ink-soft)" }}>{d.orders30} paid orders</span>
        </div>
        <div className="rs-stat">
          <p>Waiting for launches</p>
          <strong>{d.waitingPeople}</strong>
          <Link href="/admin/waitlist">{d.waitlistProducts} coming-soon products</Link>
        </div>
      </div>

      <div className="rs-split-2">
        <section className="rs-sheet">
          <h2>Latest orders</h2>
          {d.recent.length ? <OrderRows orders={d.recent} hrefBase="/admin/orders" /> : <EmptyState title="No orders yet" />}
        </section>
        <div>
          <section className="rs-sheet">
            <h2>Catalogue</h2>
            <dl className="rs-kv">
              <dt>Live</dt>
              <dd>{d.liveProducts}</dd>
              <dt>Coming soon</dt>
              <dd>{d.waitlistProducts}</dd>
              <dt>Drafts</dt>
              <dd>{d.drafts}</dd>
              <dt>Drop sign-ups</dt>
              <dd>{d.subscribers}</dd>
            </dl>
            <div className="rs-form-actions" style={{ marginTop: 16 }}>
              <Link href="/admin/products" className="rs-btn rs-btn-quiet rs-btn-sm">
                ALL PRODUCTS
              </Link>
              <Link href="/admin/products/import" className="rs-btn rs-btn-quiet rs-btn-sm">
                IMPORT CSV
              </Link>
            </div>
          </section>
          <section className="rs-sheet">
            <h2>Low stock</h2>
            {d.lowStock.length === 0 ? (
              <p style={{ margin: 0, color: "var(--ink-soft)" }}>Everything live has more than 10 in stock.</p>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {d.lowStock.map((p) => (
                  <li key={p.id} style={{ marginBottom: 6 }}>
                    <Link href={`/admin/products/${p.id}`} style={{ fontWeight: 700 }}>
                      {p.name}
                    </Link>{" "}
                    <span className={p.stock <= 0 ? "rs-attention" : ""}>{p.stock <= 0 ? "sold out" : `${p.stock} left`}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
