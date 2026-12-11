"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { Magnetic, Reveal, SectionHeading, EASE } from "./motion";
import { COMBO_CONTENTS, flavourSlug, packFor } from "./content";
import { Check, Lockup } from "./icons";
import { useStore } from "@/components/store";
import { boxParts, boxSplitter } from "@/lib/box";
import { formatRupees } from "@/lib/money";
import { packLabel, type ProductFamily } from "@/lib/products";
import type { Product } from "@/lib/types";

/* Build your crunch box: packs drop into the crate as you add them, any
   flavours and as many as you like. The box is sold as the cheapest mix of
   the shop's own packs and combos that holds it, so the price is always one
   set in /admin. A meter shows how close the jhola is to free delivery. The
   crate rises and rotates with scroll; the panel's corners settle as it arrives. */

const SLOTS = 6;
const MAX_PACKS = 24;

export function BuildBox({ families, combos }: { families: ProductFamily[]; combos: Product[] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { addMany, totals, shippingRules } = useStore();
  const uid = useRef(0);
  const keys = families.map((f) => flavourSlug(f.lead.slug));
  const split = useMemo(
    () => boxSplitter(boxParts(families.map((f) => ({ key: flavourSlug(f.lead.slug), options: f.options })), combos, COMBO_CONTENTS)),
    [families, combos],
  );
  // Start with one of each, the most common first order
  const [picks, setPicks] = useState(() => keys.map((flavour) => ({ key: uid.current++, flavour })));
  const [added, setAdded] = useState(false);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 100, damping: 26 });
  const crateY = useTransform(p, [0, 1], [80, -80]);
  const crateRotate = useTransform(p, [0, 1], [-6, 4]);
  const panelRadius = useTransform(p, [0, 0.35], [80, 36]);

  const byFlavour = new Map(families.map((f, i) => [keys[i], f]));
  const count = (flavour: string) => picks.filter((x) => x.flavour === flavour).length;
  const counts = keys.map(count);
  const box = split(counts);
  // A mix the packs can't make yet: suggest the one pack that would finish it
  const finisher = !box && picks.length > 1 ? families.find((_, i) => split(counts.map((n, j) => (j === i ? n + 1 : n)))) : undefined;
  const withJhola = totals.subtotalPaise + (box?.totalPaise ?? 0);
  const left = Math.max(shippingRules.freeDeliveryFromPaise - withJhola, 0);
  const progress = Math.min(withJhola / shippingRules.freeDeliveryFromPaise, 1);

  const plus = (flavour: string) => setPicks((o) => (o.length >= MAX_PACKS ? o : [...o, { key: uid.current++, flavour }]));
  const minus = (flavour: string) =>
    setPicks((o) => {
      const i = o.map((x) => x.flavour).lastIndexOf(flavour);
      return i < 0 ? o : [...o.slice(0, i), ...o.slice(i + 1)];
    });

  const addBox = () => {
    if (!box) return;
    addMany(box.items, `Your box of ${picks.length} packs is in your jhola`);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2000);
  };

  if (families.length === 0) return null;

  return (
    <section className="rs-section rs-section-wide" id="box" ref={ref} aria-labelledby="box-title">
      <motion.div className="rs-box" style={reduce ? undefined : { borderRadius: panelRadius }}>
        <div className="rs-box-media">
          <motion.div className="rs-crate-move" style={reduce ? undefined : { y: crateY, rotate: crateRotate }}>
            <div className="rs-crate-wrap">
              <div className="rs-crate rs-ticket">
                <div className="rs-crate-head">
                  <span>
                    {picks.length} {picks.length === 1 ? "pack" : "packs"}
                  </span>
                  <Lockup />
                </div>
                <ul className="rs-slots" aria-label="Packs in your box">
                  {Array.from({ length: SLOTS }, (_, i) => {
                    const item = picks[i];
                    const pack = item && byFlavour.get(item.flavour)?.lead;
                    return (
                      <li key={i} className={`rs-slot${pack ? " is-filled" : ""}`}>
                        <AnimatePresence initial={false}>
                          {pack && (
                            <motion.img
                              key={item.key}
                              className="rs-pack-shot"
                              src={pack.images[0]?.url}
                              alt={pack.name}
                              initial={reduce ? false : { y: -60, rotate: -18, scale: 0.6, opacity: 0 }}
                              animate={{ y: 0, rotate: 0, scale: 1, opacity: 1 }}
                              exit={{ y: -30, scale: 0.7, opacity: 0, transition: { duration: 0.2 } }}
                              transition={{ type: "spring", stiffness: 380, damping: 18 }}
                            />
                          )}
                        </AnimatePresence>
                        {!pack && <span className="rs-slot-plus" aria-hidden="true">+</span>}
                      </li>
                    );
                  })}
                </ul>
                <AnimatePresence>
                  {picks.length > SLOTS && (
                    <motion.span
                      key="more"
                      className="rs-more-chip"
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.6, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 500, damping: 20 }}
                    >
                      +{picks.length - SLOTS} more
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
            Any flavours, as many packs as you like. We pack it into our packs and combos at the lowest price. Free delivery above{" "}
            {formatRupees(shippingRules.freeDeliveryFromPaise)}.
          </Reveal>

          <ul className="rs-box-rows">
            {families.map((family, i) => {
              const flavour = keys[i];
              const lead = family.lead;
              const n = count(flavour);
              return (
                <li key={family.key} className={`rs-box-row rs-tone-${lead.tone}`}>
                  <span className="rs-box-thumb">{lead.images[0] && <img className="rs-pack-shot" src={lead.images[0].url} alt="" />}</span>
                  <span className="rs-box-name">
                    {packFor(lead.slug)?.short ?? lead.name}
                    <small>
                      {lead.tag ? `${lead.tag} · ` : ""}
                      {formatRupees(lead.pricePaise)} for {packLabel(lead)}
                    </small>
                  </span>
                  <span className="rs-qty" role="group" aria-label={`${lead.name} in your box`}>
                    <button type="button" onClick={() => minus(flavour)} disabled={n === 0} aria-label={`One less ${lead.name}`}>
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
                    <button type="button" onClick={() => plus(flavour)} disabled={picks.length >= MAX_PACKS} aria-label={`One more ${lead.name}`}>
                      +
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>

          <p className="rs-box-summary" aria-live="polite">
            {box ? (
              <>
                Packed as{" "}
                {box.items.map((item, i) => (
                  <span key={item.product.id}>
                    {i > 0 && " + "}
                    <b>
                      {item.quantity > 1 ? `${item.quantity} × ` : ""}
                      {item.product.name}
                      {item.product.category === "box" ? "" : ` (${packLabel(item.product)})`}
                    </b>
                  </span>
                ))}
              </>
            ) : picks.length === 0 ? (
              "Tap + to drop packs into your box."
            ) : picks.length === 1 ? (
              "Add one more: the smallest box is two packs."
            ) : finisher ? (
              `Add one more ${packFor(finisher.lead.slug)?.short ?? finisher.lead.name} to finish your box.`
            ) : (
              "This mix doesn't fit our packs yet. Add or take out a pack."
            )}
          </p>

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
            <Magnetic className="rs-btn" onClick={addBox} ariaLabel={box ? undefined : "Finish your box first"}>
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
                  ) : box ? (
                    `ADD ${picks.length} PACKS · ${formatRupees(box.totalPaise)}`
                  ) : picks.length ? (
                    "ADD ONE MORE PACK"
                  ) : (
                    "PICK SOME PACKS"
                  )}
                </motion.span>
              </AnimatePresence>
            </Magnetic>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
