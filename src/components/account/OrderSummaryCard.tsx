import Link from "next/link";
import { StatusBadge } from "@/components/ui";
import { formatRupees } from "@/lib/money";
import { resolveImageUrl } from "@/lib/images";
import { getPublicEnv } from "@/lib/env";
import type { Order } from "@/lib/types";

export const orderDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export function OrderRows({ orders, hrefBase = "/account/orders" }: { orders: Order[]; hrefBase?: string }) {
  const base = getPublicEnv().supabaseUrl;
  return (
    <div>
      {orders.map((o) => {
        const count = o.items.reduce((n, i) => n + i.quantity, 0);
        return (
          <div key={o.id} className="rs-order-row">
            <div>
              <h3>
                <Link href={`${hrefBase}/${o.id}`}>{o.orderNumber}</Link>
              </h3>
              <p>
                {orderDate(o.createdAt)} · {count} {count === 1 ? "item" : "items"}
              </p>
              <div className="rs-order-thumbs" aria-hidden="true">
                {o.items.slice(0, 5).map((i) => {
                  const src = resolveImageUrl(i.imagePath, base);
                  return <span key={i.id} className="rs-thumb">{src && <img src={src} alt="" />}</span>;
                })}
              </div>
            </div>
            <StatusBadge status={o.status} />
            <div style={{ textAlign: "right" }}>
              <strong style={{ fontFamily: "var(--display)", fontWeight: 400, fontSize: 24 }}>{formatRupees(o.totalPaise)}</strong>
              <p>
                <Link href={`${hrefBase}/${o.id}`} style={{ color: "var(--accent)", fontWeight: 700 }}>
                  View details
                </Link>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
