import type { Metadata } from "next";
import Link from "next/link";
import { orderDate } from "@/components/account/OrderSummaryCard";
import { EmptyState } from "@/components/ui";
import { getMyOrders } from "@/lib/data/account";
import { formatRupees } from "@/lib/money";

export const metadata: Metadata = { title: "Invoices" };

export default async function InvoicesPage() {
  const orders = (await getMyOrders()).filter((o) => o.invoiceNumber);
  return (
    <section className="rs-sheet">
      <h2>Invoices</h2>
      {orders.length === 0 ? (
        <EmptyState title="No invoices yet">
          <p>An invoice is created as soon as an order is paid.</p>
        </EmptyState>
      ) : (
        <div className="rs-table-wrap">
          <table className="rs-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Order</th>
                <th>Date</th>
                <th className="rs-num">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/account/invoices/${o.id}`}>{o.invoiceNumber}</Link>
                  </td>
                  <td>{o.orderNumber}</td>
                  <td>{orderDate(o.paidAt ?? o.createdAt)}</td>
                  <td className="rs-num">{formatRupees(o.totalPaise)}</td>
                  <td className="rs-num">
                    <Link href={`/account/invoices/${o.id}`} className="rs-btn rs-btn-quiet rs-btn-sm">
                      VIEW
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
