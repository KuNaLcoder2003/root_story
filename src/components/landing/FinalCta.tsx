"use client";

import { motion, useReducedMotion } from "framer-motion";
import { packFor } from "./content";
import { Magnetic, Reveal, SectionHeading } from "./motion";
import { Arrow } from "./icons";
import { useStore } from "@/components/store";
import { formatRupees } from "@/lib/money";
import type { Product } from "@/lib/types";

/* "Still reading the back? Respect. Now go eat." — the line printed at the
   bottom of every pack, as the last call to action. Mascots bob along. */

export function FinalCta({ products, starter }: { products: Product[]; starter: Product | null }) {
  const reduce = useReducedMotion();
  const { add, shippingRules } = useStore();
  const starterLive = starter?.status === "live" && starter.stock > 0 ? starter : null;
  const mascots = products.map((p) => packFor(p.slug)).filter((p) => p !== undefined);

  return (
    <section className="rs-final" aria-labelledby="final-title">
      <div className="rs-stripes" aria-hidden="true" />
      <div className="rs-final-inner">
        <SectionHeading id="final-title" lines={["Still reading?", "Respect. Now go eat."]} />
        <Reveal as="p" className="rs-lead" delay={0.2}>
          Free delivery above {formatRupees(shippingRules.freeDeliveryFromPaise)}. Ships in 24 hours.
        </Reveal>
        <Reveal className="rs-final-ctas" delay={0.3}>
          <Magnetic className="rs-btn" href="#shop">
            SHOP THE SNACKS <Arrow />
          </Magnetic>
          {starterLive && (
            <Magnetic className="rs-btn rs-btn-ghost" onClick={() => add(starterLive)}>
              TRY ALL 3 · {formatRupees(starterLive.pricePaise)}
            </Magnetic>
          )}
        </Reveal>
        {mascots.length > 0 && (
          <div className="rs-final-mascots" aria-hidden="true">
            {mascots.map((m, i) => (
              <motion.div
                key={m.mascot}
                className="rs-final-mascot"
                animate={reduce ? undefined : { y: [0, -10, 0], rotate: [0, i % 2 ? 2 : -2, 0] }}
                transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut", delay: i * 0.6 }}
              >
                <div className="rs-ticket">
                  <img src={m.mascot} alt="" loading="lazy" />
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
