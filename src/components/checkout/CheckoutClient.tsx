"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/components/store";
import { AddressForm, AddressText } from "@/components/account/AddressForm";
import { DeliveryMeter } from "@/components/landing/Cart";
import { Alert, EmptyState } from "@/components/ui";
import { EASE } from "@/components/landing/motion";
import { formatRupees } from "@/lib/money";
import { payWithRazorpay, type PaymentParams } from "@/lib/razorpay-client";
import type { Address } from "@/lib/types";

type Problem = { message: string; details?: string[]; tone?: "error" | "warn" };

export function CheckoutClient({
  addresses,
  profile,
  paymentsReady,
}: {
  addresses: Address[];
  profile: { fullName: string; phone: string | null };
  paymentsReady: boolean;
}) {
  const router = useRouter();
  const { lines, totals, ready, clear } = useStore();
  const [addressId, setAddressId] = useState(addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? "");
  const [adding, setAdding] = useState(addresses.length === 0);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [pending, setPending] = useState<PaymentParams | null>(null);

  // A saved-but-unpaid order only matches the jhola it was made from
  const cartKey = lines.map((l) => `${l.productId}x${l.quantity}`).join(",") + "|" + addressId;
  const [pendingKey, setPendingKey] = useState("");
  useEffect(() => {
    if (pending && pendingKey !== cartKey) setPending(null);
  }, [cartKey, pending, pendingKey]);

  const selected = addresses.find((a) => a.id === addressId);

  const pay = async () => {
    setProblem(null);
    if (!selected) return setProblem({ message: "Choose a delivery address first." });
    setBusy(true);
    try {
      let params = pending;
      if (!params) {
        const res = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ addressId, items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })) }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          router.push("/login?next=/checkout");
          return;
        }
        if (!res.ok) {
          setProblem({ message: data.error ?? "Couldn't start the payment.", details: data.details, tone: res.status === 409 ? "warn" : "error" });
          return;
        }
        params = { ...(data as PaymentParams), phone: selected.phone };
        setPending(params);
        setPendingKey(cartKey);
      }

      const outcome = await payWithRazorpay(params);
      if (outcome.kind === "paid") {
        clear();
        router.push(`/account/orders/${outcome.orderId}?placed=1`);
        return;
      }
      if (outcome.kind === "failed") {
        setProblem({ message: `${outcome.message} No money was taken, or it will be refunded automatically. You can try again.` });
      } else {
        setProblem({ tone: "warn", message: `Payment not finished. Your order ${params.orderNumber} is saved, so press Pay again whenever you're ready.` });
      }
    } catch (e) {
      setProblem({ message: e instanceof Error ? e.message : "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  if (ready && lines.length === 0) {
    return (
      <EmptyState title="Nothing to check out" art="/images/mascots/jowar.webp">
        <p>Your jhola is empty.</p>
        <Link className="rs-btn" href="/#shop">
          SHOP THE SNACKS
        </Link>
      </EmptyState>
    );
  }

  return (
    <div className="rs-split-2">
      <section className="rs-sheet" aria-labelledby="addr-title">
        <h2 id="addr-title">Deliver to</h2>
        {addresses.length > 0 && (
          <div className="rs-address-list" role="radiogroup" aria-label="Delivery address">
            {addresses.map((a) => (
              <label key={a.id} className="rs-address-card">
                <input type="radio" name="address" value={a.id} checked={addressId === a.id} onChange={() => setAddressId(a.id)} />
                <span>
                  <span className="rs-address-head">
                    <strong>{a.label}</strong>
                    {a.isDefault && <span className="rs-badge rs-badge-neutral">Default</span>}
                  </span>
                  <AddressText a={a} />
                </span>
              </label>
            ))}
          </div>
        )}

        <AnimatePresence initial={false}>
          {adding ? (
            <motion.div key="form" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.4, ease: EASE }} style={{ overflow: "hidden" }}>
              <div style={{ paddingTop: addresses.length ? 22 : 0 }}>
                {addresses.length > 0 && <h3 className="rs-sheet-title" style={{ fontSize: 22 }}>New address</h3>}
                <AddressForm
                  defaults={profile}
                  submitLabel="SAVE AND USE THIS ADDRESS"
                  onSaved={(id) => {
                    setAddressId(id);
                    setAdding(false);
                    router.refresh();
                  }}
                  onCancel={addresses.length ? () => setAdding(false) : undefined}
                />
              </div>
            </motion.div>
          ) : (
            <motion.div key="btn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <button type="button" className="rs-text-btn" style={{ marginTop: 14 }} onClick={() => setAdding(true)}>
                + Add a new address
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <aside className="rs-sheet rs-summary rs-sticky" aria-label="Order summary">
        <h2>Your order</h2>
        <ul className="rs-summary-items">
          {lines.map((l) => (
            <li key={l.productId}>
              <span>
                {l.name} <span className="rs-summary-qty">× {l.quantity}</span>
              </span>
              <strong>{formatRupees(l.unitPricePaise * l.quantity)}</strong>
            </li>
          ))}
        </ul>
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
            <dt>To pay</dt>
            <dd>{formatRupees(totals.totalPaise)}</dd>
          </div>
        </dl>

        <AnimatePresence>
          {problem && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ margin: "14px 0" }}>
              <Alert tone={problem.tone ?? "error"}>
                {problem.message}
                {problem.details && (
                  <ul>
                    {problem.details.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                )}
                {problem.details && (
                  <p style={{ margin: "8px 0 0" }}>
                    <Link href="/jhola">Update your jhola</Link>
                  </p>
                )}
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>

        {!paymentsReady ? (
          <Alert tone="warn">Payments aren&apos;t set up yet. Add the Razorpay test keys to .env.local.</Alert>
        ) : (
          <button type="button" className="rs-btn" onClick={pay} disabled={busy || !selected || !ready} style={{ marginTop: 16 }}>
            {busy ? "OPENING PAYMENT…" : `PAY ${formatRupees(totals.totalPaise)}`}
          </button>
        )}
        <p className="rs-pay-note">
          Secure payment by Razorpay: UPI, cards, netbanking and wallets. The final amount is confirmed by our server before you pay.
        </p>
      </aside>
    </div>
  );
}
