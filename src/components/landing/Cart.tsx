"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "./motion";
import { Arrow, Check, CloseIcon } from "./icons";
import { useScrollLock, useStore } from "@/components/store";
import { formatRupees } from "@/lib/money";

/* ---------- Free-delivery meter (shared by the drawer and the jhola page) ---------- */

export function DeliveryMeter() {
  const { totals, shippingRules } = useStore();
  const progress = totals.freeDelivery ? 1 : Math.min(totals.subtotalPaise / shippingRules.freeDeliveryFromPaise, 1);
  return (
    <div className="rs-meter" aria-live="polite">
      <p>
        {totals.freeDelivery ? (
          <>
            <Check /> Free delivery unlocked
          </>
        ) : (
          <>{formatRupees(totals.remainingForFreePaise)} more for free delivery</>
        )}
      </p>
      <div className="rs-meter-track">
        <motion.div className="rs-meter-fill" initial={{ scaleX: 0 }} animate={{ scaleX: progress }} transition={{ duration: 0.8, ease: EASE }} />
      </div>
    </div>
  );
}

/* ---------- One jhola line with quantity controls ---------- */

export function CartLineRow({ id }: { id: string }) {
  const { lines, setQty } = useStore();
  const l = lines.find((x) => x.productId === id);
  if (!l) return null;
  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 30, height: 0, marginBottom: 0, paddingBlock: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className={`rs-cart-line rs-tone-${l.tone}`}
    >
      <Link href={`/products/${l.slug}`} className="rs-cart-line-img" tabIndex={-1} aria-hidden="true">
        {l.image && <img src={l.image} alt="" />}
      </Link>
      <div className="rs-cart-line-info">
        <p className="rs-cart-line-name">
          <Link href={`/products/${l.slug}`}>{l.name}</Link>
        </p>
        <p className="rs-cart-line-price">
          {formatRupees(l.unitPricePaise * l.quantity)}
          <small> · {l.sizeLabel}</small>
        </p>
      </div>
      <div className="rs-qty" role="group" aria-label={`Quantity of ${l.name}`}>
        <button type="button" onClick={() => setQty(l.productId, l.quantity - 1)} aria-label={l.quantity === 1 ? `Remove ${l.name}` : `One less ${l.name}`}>
          −
        </button>
        <span aria-live="polite">{l.quantity}</span>
        <button type="button" onClick={() => setQty(l.productId, l.quantity + 1)} aria-label={`One more ${l.name}`} disabled={l.quantity >= 20}>
          +
        </button>
      </div>
    </motion.li>
  );
}

/* ---------- Slide-in jhola ---------- */

export function CartDrawer() {
  const { lines, totals, cartOpen, closeCart, count } = useStore();
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  useScrollLock(cartOpen);

  useEffect(() => {
    if (!cartOpen) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCart();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      returnFocus.current?.focus();
    };
  }, [cartOpen, closeCart]);

  return (
    <AnimatePresence>
      {cartOpen && (
        <motion.div className="rs-drawer-layer" initial={{ opacity: 1 }} exit={{ opacity: 1 }}>
          <motion.div className="rs-backdrop" onClick={closeCart} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} />
          <motion.aside
            className="rs-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rs-drawer-title"
            initial={{ x: "105%" }}
            animate={{ x: 0 }}
            exit={{ x: "105%" }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <div className="rs-drawer-head">
              <h2 id="rs-drawer-title">
                Your jhola <span>({count})</span>
              </h2>
              <button ref={closeRef} type="button" className="rs-icon-btn" onClick={closeCart} aria-label="Close jhola">
                <CloseIcon />
              </button>
            </div>

            <DeliveryMeter />

            {lines.length === 0 ? (
              <div className="rs-drawer-empty">
                <p>Your jhola is empty. Start with the First Crunch Box: one of every snack for ₹199.</p>
                <Link className="rs-link" href="/#box" onClick={closeCart}>
                  SEE THE BOX <Arrow />
                </Link>
              </div>
            ) : (
              <ul className="rs-lines">
                <AnimatePresence initial={false}>
                  {lines.map((l) => (
                    <CartLineRow key={l.productId} id={l.productId} />
                  ))}
                </AnimatePresence>
              </ul>
            )}

            <div className="rs-drawer-foot">
              <div className="rs-subtotal">
                <span>Subtotal</span>
                <strong>{formatRupees(totals.subtotalPaise)}</strong>
              </div>
              <div className="rs-drawer-actions">
                <Link href="/jhola" className="rs-btn rs-btn-ghost" onClick={closeCart}>
                  VIEW JHOLA
                </Link>
                {lines.length > 0 ? (
                  <Link href="/checkout" className="rs-btn" onClick={closeCart}>
                    CHECKOUT
                  </Link>
                ) : (
                  <button type="button" className="rs-btn" disabled>
                    CHECKOUT
                  </button>
                )}
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Toast ---------- */

export function CartToast() {
  const { toast, openCart } = useStore();
  return (
    <div className="rs-toast-region" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.key}
            className={`rs-toast${toast.tone === "warn" ? " rs-toast-warn" : ""}`}
            initial={{ y: 80, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
          >
            <span className="rs-toast-check">{toast.tone === "warn" ? "!" : <Check />}</span>
            <span>{toast.text}</span>
            <button type="button" onClick={openCart}>
              View
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
