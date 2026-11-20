"use client";

import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { useStore } from "@/components/store";
import { CartLineRow, DeliveryMeter } from "@/components/landing/Cart";
import { EmptyState, PageHead } from "@/components/ui";
import { Arrow } from "@/components/landing/icons";
import { formatRupees } from "@/lib/money";

export function JholaPage() {
  const { lines, totals, ready, clear } = useStore();

  return (
    <div className="rs-page">
      <PageHead lines={["Your", "jhola"]} lead={ready && lines.length > 0 ? `${totals.itemCount} ${totals.itemCount === 1 ? "item" : "items"}, ready when you are.` : undefined} />

      {!ready ? null : lines.length === 0 ? (
        <EmptyState title="Your jhola is empty">
          <p>Start with the First Crunch Box: one of every snack for ₹199, with free delivery.</p>
          <div className="rs-form-actions" style={{ justifyContent: "center" }}>
            <Link className="rs-btn" href="/#shop">
              SHOP THE GANG
            </Link>
            <Link className="rs-btn rs-btn-ghost" href="/#box">
              SEE THE BOX
            </Link>
          </div>
        </EmptyState>
      ) : (
        <div className="rs-split-2">
          <section className="rs-sheet" aria-label="Items">
            <ul className="rs-jhola-lines">
              <AnimatePresence initial={false}>
                {lines.map((l) => (
                  <CartLineRow key={l.productId} id={l.productId} />
                ))}
              </AnimatePresence>
            </ul>
            <div className="rs-form-actions" style={{ marginTop: 16, justifyContent: "space-between" }}>
              <Link href="/#shop" className="rs-link">
                KEEP SHOPPING <Arrow />
              </Link>
              <button type="button" className="rs-text-btn" onClick={() => window.confirm("Empty your jhola?") && clear()}>
                Empty jhola
              </button>
            </div>
          </section>

          <aside className="rs-sheet rs-summary rs-sticky" aria-label="Order summary">
            <h2>Summary</h2>
            <DeliveryMeter />
            <dl>
              <div>
                <dt>Subtotal</dt>
                <dd>{formatRupees(totals.subtotalPaise)}</dd>
              </div>
              <div>
                <dt>Delivery</dt>
                <dd>{totals.shippingPaise === 0 ? "Free" : formatRupees(totals.shippingPaise)}</dd>
              </div>
              <div className="rs-summary-total">
                <dt>Total</dt>
                <dd>{formatRupees(totals.totalPaise)}</dd>
              </div>
            </dl>
            <Link href="/checkout" className="rs-btn" style={{ marginTop: 16 }}>
              CHECKOUT
            </Link>
            <p className="rs-pay-note">Prices include GST. Pay by UPI, card, netbanking or wallet.</p>
          </aside>
        </div>
      )}
    </div>
  );
}
