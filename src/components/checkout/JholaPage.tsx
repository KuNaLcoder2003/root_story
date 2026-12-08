"use client";

import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { useStore } from "@/components/store";
import { CartLineRow, CrossSell, DeliveryMeter } from "@/components/landing/Cart";
import { EmptyState, PageHead } from "@/components/ui";
import { Arrow, ShieldIcon, TruckIcon } from "@/components/landing/icons";
import { TRIO_SLUG } from "@/components/landing/content";
import { formatRupees } from "@/lib/money";

export function JholaPage() {
  const { lines, totals, ready, clear, catalog, add } = useStore();
  const starter = catalog.find((p) => p.slug === TRIO_SLUG && p.status === "live" && p.stock > 0);

  return (
    <div className="rs-page">
      <PageHead
        kicker="Your bag"
        lines={["Your", "jhola."]}
        lead={ready && lines.length > 0 ? `${totals.itemCount} ${totals.itemCount === 1 ? "item" : "items"}, ready when you are.` : undefined}
      />

      {!ready ? null : lines.length === 0 ? (
        <EmptyState title="Your jhola is empty" art="/images/mascots/spinach.webp">
          <p>Don&apos;t leave it hanging. Start with one of each flavour, or pick your favourite.</p>
          <div className="rs-form-actions" style={{ justifyContent: "center" }}>
            <Link className="rs-btn" href="/#shop">
              SHOP THE SNACKS
            </Link>
            {starter ? (
              <button type="button" className="rs-btn rs-btn-ghost" onClick={() => add(starter)}>
                TRY ALL 3 · {formatRupees(starter.pricePaise)}
              </button>
            ) : (
              <Link className="rs-btn rs-btn-ghost" href="/#box">
                BUILD A BOX
              </Link>
            )}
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
            <CrossSell max={2} title="Pairs well with your jhola" />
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
              CHECKOUT <Arrow />
            </Link>
            <ul className="rs-trust">
              <li>
                <ShieldIcon /> Secure payments
              </li>
              <li>
                <TruckIcon /> Ships in 24 hours
              </li>
            </ul>
            <p className="rs-pay-note">Prices include GST. Pay by UPI, card, netbanking or wallet.</p>
          </aside>
        </div>
      )}
    </div>
  );
}
