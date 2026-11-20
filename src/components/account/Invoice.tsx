import { getSellerConfig } from "@/lib/env";
import { gstBreakdown } from "@/lib/invoice";
import { formatRupees } from "@/lib/money";
import type { Order } from "@/lib/types";
import { PrintButton } from "./PrintButton";

const d = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

/** Tax invoice for a paid order. Prices are GST-inclusive; the tax shown is backed out. */
export function Invoice({ order }: { order: Order }) {
  const seller = getSellerConfig();
  const a = order.shippingAddress;
  const gst = gstBreakdown(order.totalPaise, seller.gstRatePercent, seller.state, a.state);

  return (
    <article className="rs-invoice" aria-label={`Invoice ${order.invoiceNumber}`}>
      <header className="rs-invoice-head">
        <div>
          <h1>Tax invoice</h1>
          <p style={{ margin: "6px 0 0", fontWeight: 700 }}>{seller.name}</p>
          <p style={{ margin: 0 }}>{seller.address}</p>
          {seller.gstin && <p style={{ margin: 0 }}>GSTIN: {seller.gstin}</p>}
          {seller.fssai && <p style={{ margin: 0 }}>FSSAI: {seller.fssai}</p>}
        </div>
        <div className="rs-invoice-meta">
          <p>
            <strong>Invoice no.</strong> {order.invoiceNumber}
          </p>
          <p>
            <strong>Invoice date</strong> {d(order.paidAt ?? order.createdAt)}
          </p>
          <p>
            <strong>Order no.</strong> {order.orderNumber}
          </p>
          {order.razorpayPaymentId && (
            <p>
              <strong>Payment ref.</strong> <span className="rs-code">{order.razorpayPaymentId}</span>
            </p>
          )}
          <p>
            <strong>Place of supply</strong> {a.state}
          </p>
        </div>
      </header>

      <div className="rs-invoice-parties">
        <div>
          <h2>Billed and shipped to</h2>
          <p>
            <strong>{a.fullName}</strong>
          </p>
          <p>
            {a.line1}
            {a.line2 ? `, ${a.line2}` : ""}
          </p>
          <p>
            {a.city}, {a.state} {a.pincode}
          </p>
          <p>
            {a.phone} · {order.customerEmail}
          </p>
        </div>
      </div>

      <div className="rs-table-wrap">
        <table className="rs-table">
          <thead>
            <tr>
              <th>Item</th>
              <th className="rs-num">Qty</th>
              <th className="rs-num">Rate</th>
              <th className="rs-num">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((i) => (
              <tr key={i.id}>
                <td>
                  {i.productName}
                  {i.sizeLabel && <span style={{ color: "var(--ink-soft)" }}> · {i.sizeLabel}</span>}
                </td>
                <td className="rs-num">{i.quantity}</td>
                <td className="rs-num">{formatRupees(i.unitPricePaise)}</td>
                <td className="rs-num">{formatRupees(i.lineTotalPaise)}</td>
              </tr>
            ))}
            {order.shippingPaise > 0 && (
              <tr>
                <td>Delivery</td>
                <td className="rs-num">1</td>
                <td className="rs-num">{formatRupees(order.shippingPaise)}</td>
                <td className="rs-num">{formatRupees(order.shippingPaise)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="rs-invoice-totals">
        <div>
          <span>Taxable value</span>
          <span>{formatRupees(gst.taxablePaise)}</span>
        </div>
        {gst.intraState ? (
          <>
            <div>
              <span>CGST @ {gst.ratePercent / 2}%</span>
              <span>{formatRupees(gst.cgstPaise)}</span>
            </div>
            <div>
              <span>SGST @ {gst.ratePercent / 2}%</span>
              <span>{formatRupees(gst.sgstPaise)}</span>
            </div>
          </>
        ) : (
          <div>
            <span>IGST @ {gst.ratePercent}%</span>
            <span>{formatRupees(gst.igstPaise)}</span>
          </div>
        )}
        {order.discountPaise > 0 && (
          <div>
            <span>Discount</span>
            <span>−{formatRupees(order.discountPaise)}</span>
          </div>
        )}
        <div className="rs-grand">
          <span>Total paid</span>
          <span>{formatRupees(order.totalPaise)}</span>
        </div>
      </div>

      <p className="rs-invoice-foot">
        All prices include GST. This is a computer-generated invoice and needs no signature. Questions? support@therootstory.in
      </p>
      <div className="rs-no-print" style={{ marginTop: 20 }}>
        <PrintButton />
      </div>
    </article>
  );
}
