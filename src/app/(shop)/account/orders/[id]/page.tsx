import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddressText } from "@/components/account/AddressForm";
import { OrderActions } from "@/components/account/OrderActions";
import { orderDate } from "@/components/account/OrderSummaryCard";
import { TrackingTimeline } from "@/components/account/TrackingTimeline";
import { Celebrate } from "@/components/account/Celebrate";
import { Alert, StatusBadge } from "@/components/ui";
import { getMyOrder } from "@/lib/data/account";
import { getPublicEnv } from "@/lib/env";
import { resolveImageUrl } from "@/lib/images";
import { formatRupees } from "@/lib/money";
import { isPayable } from "@/lib/order-status";

export const metadata: Metadata = { title: "Order details" };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ placed?: string }> }) {
  const [{ id }, { placed }] = await Promise.all([params, searchParams]);
  const order = await getMyOrder(id);
  if (!order) notFound();
  const base = getPublicEnv().supabaseUrl;

  return (
    <>
      {placed && order.status === "paid" && <Celebrate orderNumber={order.orderNumber} />}
      {placed && isPayable(order.status) && (
        <div style={{ marginBottom: 20 }}>
          <Alert tone="info">We&apos;re confirming your payment with the bank. This page updates within a minute; refresh to check.</Alert>
        </div>
      )}

      <div className="rs-split-2">
        <div>
          <section className="rs-sheet">
            <div className="rs-toolbar" style={{ marginBottom: 6 }}>
              <h2 style={{ margin: 0 }}>{order.orderNumber}</h2>
              <StatusBadge status={order.status} />
            </div>
            <p style={{ margin: "0 0 18px", color: "var(--ink-soft)" }}>Placed on {orderDate(order.createdAt)}</p>
            {isPayable(order.status) ? (
              <OrderActions orderId={order.id} totalPaise={order.totalPaise} phone={order.shippingAddress.phone} />
            ) : (
              <TrackingTimeline
                status={order.status}
                events={order.events}
                courier={order.courier}
                trackingNumber={order.trackingNumber}
                trackingUrl={order.trackingUrl}
              />
            )}
          </section>

          <section className="rs-sheet">
            <h2>Items</h2>
            <ul className="rs-jhola-lines">
              {order.items.map((i) => {
                const src = resolveImageUrl(i.imagePath, base);
                return (
                  <li key={i.id} className="rs-cart-line">
                    <span className="rs-cart-line-img">{src && <img src={src} alt="" />}</span>
                    <div className="rs-cart-line-info">
                      <p className="rs-cart-line-name">
                        <Link href={`/products/${i.productSlug}`}>{i.productName}</Link>
                      </p>
                      <p className="rs-cart-line-price">
                        {formatRupees(i.lineTotalPaise)}
                        <small>
                          {" "}
                          · {i.quantity} × {formatRupees(i.unitPricePaise)}
                        </small>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <aside>
          <section className="rs-sheet rs-summary">
            <h2>Payment</h2>
            <dl>
              <div>
                <dt>Subtotal</dt>
                <dd>{formatRupees(order.subtotalPaise)}</dd>
              </div>
              <div>
                <dt>Delivery</dt>
                <dd>{order.shippingPaise ? formatRupees(order.shippingPaise) : "Free"}</dd>
              </div>
              <div className="rs-summary-total">
                <dt>Total</dt>
                <dd>{formatRupees(order.totalPaise)}</dd>
              </div>
            </dl>
            {order.invoiceNumber && (
              <Link href={`/account/invoices/${order.id}`} className="rs-btn rs-btn-ghost" style={{ marginTop: 12 }}>
                VIEW INVOICE
              </Link>
            )}
          </section>
          <section className="rs-sheet">
            <h2>Delivering to</h2>
            <AddressText a={order.shippingAddress} />
          </section>
          <p style={{ fontSize: 14, color: "var(--ink-soft)", padding: "0 8px" }}>
            Something wrong with this order? Email support@therootstory.in with {order.orderNumber}.
          </p>
        </aside>
      </div>
    </>
  );
}
