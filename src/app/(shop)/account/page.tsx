import type { Metadata } from "next";
import Link from "next/link";
import { OrderRows } from "@/components/account/OrderSummaryCard";
import { Alert, EmptyState } from "@/components/ui";
import { getAddresses, getMyOrders } from "@/lib/data/account";
import { isPaid } from "@/lib/order-status";

export const metadata: Metadata = { title: "Your account" };

const NOTICES: Record<string, { tone: "ok" | "warn"; text: string }> = {
  "password-updated": { tone: "ok", text: "Your password has been updated." },
  "admin-only": { tone: "warn", text: "That page is for admins only." },
};

export default async function AccountHome({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const { notice } = await searchParams;
  const [orders, addresses] = await Promise.all([getMyOrders(), getAddresses()]);
  const active = orders.filter((o) => ["paid", "packed", "shipped", "out_for_delivery"].includes(o.status));
  const unpaid = orders.filter((o) => o.status === "pending_payment" || o.status === "payment_failed");

  return (
    <>
      {notice && NOTICES[notice] && (
        <div style={{ marginBottom: 20 }}>
          <Alert tone={NOTICES[notice].tone}>{NOTICES[notice].text}</Alert>
        </div>
      )}
      <div className="rs-stat-row">
        <div className="rs-stat">
          <p>On the way</p>
          <strong>{active.length}</strong>
          <Link href="/account/orders">Track orders</Link>
        </div>
        <div className="rs-stat">
          <p>Orders placed</p>
          <strong>{orders.filter((o) => isPaid(o.status)).length}</strong>
          <Link href="/account/invoices">Invoices</Link>
        </div>
        <div className="rs-stat">
          <p>Saved addresses</p>
          <strong>{addresses.length}</strong>
          <Link href="/account/addresses">Manage</Link>
        </div>
      </div>

      {unpaid.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <Alert tone="warn">
            You have {unpaid.length} unpaid {unpaid.length === 1 ? "order" : "orders"}. <Link href={`/account/orders/${unpaid[0].id}`}>Finish paying</Link> or cancel it.
          </Alert>
        </div>
      )}

      <section className="rs-sheet">
        <h2>Recent orders</h2>
        {orders.length === 0 ? (
          <EmptyState title="No orders yet" art="/images/mascots/edamame.webp">
            <p>Your first jhola is waiting.</p>
            <Link className="rs-btn" href="/#shop">
              SHOP THE SNACKS
            </Link>
          </EmptyState>
        ) : (
          <OrderRows orders={orders.slice(0, 5)} />
        )}
      </section>
    </>
  );
}
