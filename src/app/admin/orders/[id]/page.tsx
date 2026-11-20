import Link from "next/link";
import { notFound } from "next/navigation";
import { AddressText } from "@/components/account/AddressForm";
import { orderDate } from "@/components/account/OrderSummaryCard";
import { TrackingTimeline } from "@/components/account/TrackingTimeline";
import { AttentionToggle, UpdateOrderForm } from "@/components/admin/UpdateOrderForm";
import { Alert, PageHead, StatusBadge } from "@/components/ui";
import { getOrderForAdmin } from "@/lib/data/admin";
import { formatRupees } from "@/lib/money";
import { adminNextStatuses } from "@/lib/order-status";

export const metadata = { title: "Order" };

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const order = await getOrderForAdmin((await params).id);
  if (!order) notFound();
  const next = adminNextStatuses(order.status);

  return (
    <>
      <ol className="rs-crumbs">
        <li>
          <Link href="/admin/orders">Orders</Link>
        </li>
        <li aria-current="page">{order.orderNumber}</li>
      </ol>
      <PageHead lines={[order.orderNumber, undefined]} lead={`Placed ${orderDate(order.createdAt)} by ${order.customerEmail}`}>
        <StatusBadge status={order.status} />
        {order.invoiceNumber && (
          <Link href={`/admin/orders/${order.id}/invoice`} className="rs-btn rs-btn-quiet rs-btn-sm">
            INVOICE
          </Link>
        )}
      </PageHead>

      {order.needsAttention && (
        <div style={{ marginBottom: 16 }}>
          <Alert tone="error">
            This order was paid after an item went out of stock. Check you can fulfil it, or cancel and refund it from the Razorpay dashboard.{" "}
            <AttentionToggle orderId={order.id} />
          </Alert>
        </div>
      )}

      <div className="rs-split-2">
        <div>
          <section className="rs-sheet">
            <h2>Items</h2>
            <div className="rs-table-wrap">
              <table className="rs-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="rs-num">Qty</th>
                    <th className="rs-num">Price</th>
                    <th className="rs-num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((i) => (
                    <tr key={i.id}>
                      <td>
                        {i.productId ? <Link href={`/admin/products/${i.productId}`}>{i.productName}</Link> : i.productName}
                        <span style={{ color: "var(--ink-soft)" }}> · {i.sizeLabel}</span>
                      </td>
                      <td className="rs-num">{i.quantity}</td>
                      <td className="rs-num">{formatRupees(i.unitPricePaise)}</td>
                      <td className="rs-num">{formatRupees(i.lineTotalPaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="rs-kv" style={{ marginTop: 16, justifyContent: "end" }}>
              <dt>Subtotal</dt>
              <dd>{formatRupees(order.subtotalPaise)}</dd>
              <dt>Delivery</dt>
              <dd>{order.shippingPaise ? formatRupees(order.shippingPaise) : "Free"}</dd>
              <dt>Total</dt>
              <dd>{formatRupees(order.totalPaise)}</dd>
            </dl>
          </section>
          <section className="rs-sheet">
            <h2>Tracking</h2>
            <TrackingTimeline status={order.status} events={order.events} courier={order.courier} trackingNumber={order.trackingNumber} trackingUrl={order.trackingUrl} />
          </section>
        </div>

        <aside>
          <section className="rs-sheet">
            <h2>Update</h2>
            {next.length ? (
              <UpdateOrderForm order={{ id: order.id, courier: order.courier, trackingNumber: order.trackingNumber, trackingUrl: order.trackingUrl }} next={next} />
            ) : (
              <p style={{ margin: 0, color: "var(--ink-soft)" }}>
                {order.status === "pending_payment" || order.status === "payment_failed"
                  ? "Waiting for the customer to pay."
                  : "This order is finished. Nothing more to do."}
              </p>
            )}
          </section>
          <section className="rs-sheet">
            <h2>Ship to</h2>
            <AddressText a={order.shippingAddress} />
          </section>
          <section className="rs-sheet">
            <h2>Payment</h2>
            <dl className="rs-kv">
              <dt>Razorpay order</dt>
              <dd className="rs-code">{order.razorpayOrderId ?? "—"}</dd>
              <dt>Payment</dt>
              <dd className="rs-code">{order.razorpayPaymentId ?? "—"}</dd>
              <dt>Paid</dt>
              <dd>{order.paidAt ? new Date(order.paidAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "Not yet"}</dd>
              <dt>Invoice</dt>
              <dd>{order.invoiceNumber ?? "—"}</dd>
            </dl>
            <p className="rs-hint">Refunds are made in the Razorpay dashboard; then mark the order Refunded here.</p>
          </section>
        </aside>
      </div>
    </>
  );
}
