"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "./motion";
import { useStore } from "@/components/store";
import { formatRupees } from "@/lib/money";
import type { Product } from "@/lib/types";

/* Phones only (CSS hides it on wider screens): once the hero has scrolled
   away, a bar offers the starter box; after the first add it becomes a jhola
   summary with a way to check out. */

export function StickyBuy({ starter, watch = "top" }: { starter: Product | null; watch?: string }) {
  const { count, totals, openCart, add } = useStore();
  const [show, setShow] = useState(false);
  const starterLive = starter?.status === "live" && starter.stock > 0 ? starter : null;

  useEffect(() => {
    const target = document.getElementById(watch);
    if (!target) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting), { threshold: 0 });
    io.observe(target);
    return () => io.disconnect();
  }, [watch]);

  if (!count && !starterLive) return null;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="rs-sticky-buy"
          role="region"
          aria-label="Quick buy"
          initial={{ y: "140%" }}
          animate={{ y: 0 }}
          exit={{ y: "140%" }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <p className="rs-sticky-copy">
            {count ? (
              <>
                <b>
                  Your jhola · {count} {count === 1 ? "item" : "items"}
                </b>
                <small>
                  {formatRupees(totals.subtotalPaise)} ·{" "}
                  {totals.freeDelivery ? "free delivery unlocked" : `${formatRupees(totals.remainingForFreePaise)} to free delivery`}
                </small>
              </>
            ) : (
              starterLive && (
                <>
                  <b>Try all 3 flavours</b>
                  <small>
                    {formatRupees(starterLive.pricePaise)}
                    {starterLive.compareAtPaise && starterLive.compareAtPaise > starterLive.pricePaise && <s>{formatRupees(starterLive.compareAtPaise)}</s>} · one of
                    each, ships free
                  </small>
                </>
              )
            )}
          </p>
          {count ? (
            <button type="button" className="rs-btn rs-btn-sm" onClick={openCart}>
              CHECKOUT
            </button>
          ) : (
            starterLive && (
              <button type="button" className="rs-btn rs-btn-sm" onClick={() => add(starterLive)}>
                ADD
              </button>
            )
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
