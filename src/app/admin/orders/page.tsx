import Link from "next/link";
import { orderDate } from "@/components/account/OrderSummaryCard";
import { EmptyState, PageHead, StatusBadge } from "@/components/ui";
import { listOrders } from "@/lib/data/admin";
import { formatRupees } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/order-status";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";

export const metadata = { title: "Orders" };

const TABS: (OrderStatus | "attention")[] = ["paid", "packed", "shipped", "out_for_delivery", "delivered", "pending_payment", "cancelled", "attention"];

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const status = sp.status === "attention" || ORDER_STATUSES.includes(sp.status as OrderStatus) ? (sp.status as OrderStatus | "attention") : undefined;
  const q = sp.q?.slice(0, 80);
  const page = Math.max(1, Number(sp.page) || 1);
  const { orders, total } = await listOrders({ status, q, page });
  const link = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { status, q, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, String(v));
    return `/admin/orders?${p}`;
  };

  return (
    <>
      <PageHead lines={["Orders", undefined]} lead={`${total} ${status ? (status === "attention" ? "needing attention" : STATUS_LABEL[status].toLowerCase()) : "in total"}`} />
      <div className="rs-toolbar">
        <nav className="rs-filter-tabs" aria-label="Filter by status">
          <Link href={link({ status: undefined, page: undefined })} aria-current={!status ? "page" : undefined}>
            All
          </Link>
          {TABS.map((s) => (
            <Link key={s} href={link({ status: s, page: undefined })} aria-current={status === s ? "page" : undefined}>
              {s === "attention" ? "Needs attention" : s === "paid" ? "To pack" : STATUS_LABEL[s]}
            </Link>
          ))}
        </nav>
        <form role="search">
          {status && <input type="hidden" name="status" value={status} />}
          <input className="rs-input" type="search" name="q" defaultValue={q} placeholder="Order number or email" aria-label="Search orders" />
          <button className="rs-btn rs-btn-quiet rs-btn-sm" type="submit">
            SEARCH
          </button>
        </form>
      </div>

      {orders.length === 0 ? (
        <EmptyState title="No orders here" />
      ) : (
        <section className="rs-sheet">
          <div className="rs-table-wrap">
            <table className="rs-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th className="rs-num">Items</th>
                  <th className="rs-num">Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/admin/orders/${o.id}`}>{o.orderNumber}</Link>
                      {o.needsAttention && <div className="rs-attention" style={{ fontSize: 12 }}>Needs attention</div>}
                    </td>
                    <td>
                      {o.shippingAddress.fullName}
                      <br />
                      <span style={{ color: "var(--ink-soft)", fontSize: 13 }}>
                        {o.customerEmail} · {o.shippingAddress.city}
                      </span>
                    </td>
                    <td>{orderDate(o.createdAt)}</td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="rs-num">{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                    <td className="rs-num">{formatRupees(o.totalPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {total > 40 && (
            <div className="rs-form-actions" style={{ marginTop: 16, justifyContent: "flex-end" }}>
              {page > 1 && (
                <Link className="rs-btn rs-btn-quiet rs-btn-sm" href={link({ page: String(page - 1) })}>
                  ← NEWER
                </Link>
              )}
              <span>
                Page {page} of {Math.ceil(total / 40)}
              </span>
              {page * 40 < total && (
                <Link className="rs-btn rs-btn-quiet rs-btn-sm" href={link({ page: String(page + 1) })}>
                  OLDER →
                </Link>
              )}
            </div>
          )}
        </section>
      )}
    </>
  );
}
