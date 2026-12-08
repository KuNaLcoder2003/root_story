"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { Magnetic, Reveal, SectionHeading, EASE } from "./motion";
import { packFor } from "./content";
import { Check, Lockup } from "./icons";
import { useStore } from "@/components/store";
import { formatRupees } from "@/lib/money";
import type { Product } from "@/lib/types";

/* Build your crunch box: packs drop into the crate as you add them, a meter
   shows how close the jhola is to free delivery, and the whole mix goes in
   with one tap. The crate rises and rotates with scroll; the panel's corners
   settle as it arrives. */

const SLOTS = 6;
const MAX_PACKS = 12;

export function BuildBox({ products, starter }: { products: Product[]; starter: Product | null }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { addMany, add, totals, shippingRules } = useStore();
  const uid = useRef(0);
  // Start with one of each, the most common first order
  const [order, setOrder] = useState(() => products.map((p) => ({ key: uid.current++, id: p.id })));
  const [added, setAdded] = useState(false);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 100, damping: 26 });
  const crateY = useTransform(p, [0, 1], [80, -80]);
  const crateRotate = useTransform(p, [0, 1], [-6, 4]);
  const panelRadius = useTransform(p, [0, 0.35], [80, 36]);

  const byId = new Map(products.map((x) => [x.id, x]));
  const count = (id: string) => order.filter((o) => o.id === id).length;
  const subtotal = order.reduce((s, o) => s + (byId.get(o.id)?.pricePaise ?? 0), 0);
  const withJhola = totals.subtotalPaise + subtotal;
  const left = Math.max(shippingRules.freeDeliveryFromPaise - withJhola, 0);
  const progress = Math.min(withJhola / shippingRules.freeDeliveryFromPaise, 1);
  const starterLive = starter?.status === "live" && starter.stock > 0 ? starter : null;

  const plus = (id: string) => setOrder((o) => (o.length >= MAX_PACKS ? o : [...o, { key: uid.current++, id }]));
  const minus = (id: string) =>
    setOrder((o) => {
      const i = o.map((x) => x.id).lastIndexOf(id);
      return i < 0 ? o : [...o.slice(0, i), ...o.slice(i + 1)];
    });

  const addBox = () => {
    if (!order.length) return;
    addMany(products.map((product) => ({ product, quantity: count(product.id) })).filter((i) => i.quantity > 0));
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2000);
  };

  if (products.length === 0) return null;

  return (
    <section className="rs-section rs-section-wide" id="box" ref={ref} aria-labelledby="box-title">
      <motion.div className="rs-box" style={reduce ? undefined : { borderRadius: panelRadius }}>
        <div className="rs-box-media">
          <motion.div className="rs-crate-move" style={reduce ? undefined : { y: crateY, rotate: crateRotate }}>
            <div className="rs-crate-wrap">
              <div className="rs-crate rs-ticket">
                <div className="rs-crate-head">
                  <span>
                    {order.length <= SLOTS ? `${order.length} of ${SLOTS} packs` : `${order.length} packs`}
                  </span>
                  <Lockup />
                </div>
                <ul className="rs-slots" aria-label="Packs in your box">
                  {Array.from({ length: SLOTS }, (_, i) => {
                    const item = order[i];
                    const product = item && byId.get(item.id);
                    return (
                      <li key={i} className={`rs-slot${product ? " is-filled" : ""}`}>
                        <AnimatePresence initial={false}>
                          {product && (
                            <motion.img
                              key={item.key}
                              className="rs-pack-shot"
                              src={product.images[0]?.url}
                              alt={product.name}
                              initial={reduce ? false : { y: -60, rotate: -18, scale: 0.6, opacity: 0 }}
                              animate={{ y: 0, rotate: 0, scale: 1, opacity: 1 }}
                              exit={{ y: -30, scale: 0.7, opacity: 0, transition: { duration: 0.2 } }}
                              transition={{ type: "spring", stiffness: 380, damping: 18 }}
                            />
                          )}
                        </AnimatePresence>
                        {!product && <span className="rs-slot-plus" aria-hidden="true">+</span>}
                      </li>
                    );
                  })}
                </ul>
                <AnimatePresence>
                  {order.length > SLOTS && (
                    <motion.span
                      key="more"
                      className="rs-more-chip"
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.6, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 500, damping: 20 }}
                    >
                      +{order.length - SLOTS} more
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="rs-box-copy">
          <Reveal>
            <p className="rs-kicker">New here? Start here</p>
          </Reveal>
          <SectionHeading id="box-title" lines={["Build your", "crunch box."]} />
          <Reveal as="p" className="rs-lead" delay={0.2}>
            Mix any flavours and add the lot in one go. Free delivery above {formatRupees(shippingRules.freeDeliveryFromPaise)}.
          </Reveal>

          <ul className="rs-box-rows">
            {products.map((product) => {
              const n = count(product.id);
              return (
                <li key={product.id} className={`rs-box-row rs-tone-${product.tone}`}>
                  <span className="rs-box-thumb">{product.images[0] && <img className="rs-pack-shot" src={product.images[0].url} alt="" />}</span>
                  <span className="rs-box-name">
                    {packFor(product.slug)?.short ?? product.name}
                    <small>
                      {product.tag ? `${product.tag} · ` : ""}
                      {formatRupees(product.pricePaise)}
                    </small>
                  </span>
                  <span className="rs-qty" role="group" aria-label={`${product.name} in your box`}>
                    <button type="button" onClick={() => minus(product.id)} disabled={n === 0} aria-label={`One less ${product.name}`}>
                      −
                    </button>
                    <span className="rs-qty-wrap">
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span
                          key={n}
                          className="rs-qty-num"
                          initial={{ y: "-100%", scale: 0.6 }}
                          animate={{ y: "0%", scale: 1 }}
                          exit={{ y: "100%", scale: 0.6 }}
                          transition={{ type: "spring", stiffness: 500, damping: 26 }}
                          aria-live="polite"
                        >
                          {n}
                        </motion.span>
                      </AnimatePresence>
                    </span>
                    <button
                      type="button"
                      onClick={() => plus(product.id)}
                      disabled={order.length >= MAX_PACKS || n >= product.stock}
                      aria-label={`One more ${product.name}`}
                    >
                      +
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="rs-box-meter" aria-live="polite">
            <p>
              {left === 0 ? (
                <>
                  <Check /> Free delivery unlocked
                </>
              ) : (
                <>{formatRupees(left)} more for free delivery</>
              )}
            </p>
            <div className="rs-meter-track">
              <motion.div className="rs-meter-fill" initial={{ scaleX: 0 }} animate={{ scaleX: progress }} transition={{ duration: 0.8, ease: EASE }} />
            </div>
            {totals.subtotalPaise > 0 && <p className="rs-fine">Counts what&apos;s already in your jhola.</p>}
          </div>

          <div className="rs-box-buy">
            <Magnetic className="rs-btn" onClick={addBox} ariaLabel={order.length ? undefined : "Add packs to your box first"}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={added ? "y" : "n"}
                  className="rs-add-inner"
                  initial={{ y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -14, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                >
                  {added ? (
                    <>
                      IN YOUR JHOLA <Check />
                    </>
                  ) : order.length ? (
                    `ADD ${order.length} ${order.length === 1 ? "PACK" : "PACKS"} · ${formatRupees(subtotal)}`
                  ) : (
                    "PICK SOME PACKS"
                  )}
                </motion.span>
              </AnimatePresence>
            </Magnetic>
            {starterLive && (
              <button type="button" className="rs-link" onClick={() => add(starterLive)}>
                OR GRAB TRY ALL 3 · {formatRupees(starterLive.pricePaise)}
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
