import type { Metadata } from "next";
import Link from "next/link";
import { OrderRows } from "@/components/account/OrderSummaryCard";
import { EmptyState } from "@/components/ui";
import { getMyOrders } from "@/lib/data/account";

export const metadata: Metadata = { title: "Your orders" };

export default async function OrdersPage() {
  const orders = await getMyOrders();
  return (
    <section className="rs-sheet">
      <h2>All orders</h2>
      {orders.length === 0 ? (
        <EmptyState title="No orders yet" art="/images/mascots/edamame.webp">
          <Link className="rs-btn" href="/#shop">
            SHOP THE SNACKS
          </Link>
        </EmptyState>
      ) : (
        <OrderRows orders={orders} />
      )}
    </section>
  );
}
