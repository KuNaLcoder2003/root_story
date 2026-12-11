"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { Magnetic, Reveal, SectionHeading, EASE } from "./motion";
import { COMBO_CONTENTS, flavourSlug, packFor } from "./content";
import { Check, Lockup } from "./icons";
import { useStore } from "@/components/store";
import { formatRupees } from "@/lib/money";
import { isBuyable, type ProductFamily } from "@/lib/products";
import type { Product } from "@/lib/types";

/* Build your crunch box: packs drop into the crate as you add them. A box is
   any two packs, one of each flavour, or up to four of one flavour, so every
   mix is one of the shop's own packs or combos and is charged that price.
   A meter shows how close the jhola is to free delivery. The crate rises and
   rotates with scroll; the panel's corners settle as it arrives. */

const MAX_PACKS = 4;

/** The pack option or combo a mix of flavours adds up to, if the shop sells it */
function boxFor(flavours: string[], families: Map<string, ProductFamily>, combos: Product[]): Product | null {
  if (flavours.length < 2) return null;
  const kinds = [...new Set(flavours)].sort();
  if (kinds.length === 1) return families.get(kinds[0])?.options.find((o) => o.packCount === flavours.length && isBuyable(o)) ?? null;
  // Mixed boxes hold one pack of each flavour in them
  if (kinds.length !== flavours.length) return null;
  const wanted = kinds.join("|");
  return combos.find((c) => isBuyable(c) && [...(COMBO_CONTENTS[c.slug] ?? [])].sort().join("|") === wanted) ?? null;
}

export function BuildBox({ families, combos }: { families: ProductFamily[]; combos: Product[] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { add, totals, shippingRules } = useStore();
  const uid = useRef(0);
  const byFlavour = new Map(families.map((f) => [flavourSlug(f.lead.slug), f]));
  // Start with one of each, the most common first order, when that box is for sale
  const [picks, setPicks] = useState(() => {
    const all = [...byFlavour.keys()];
    return boxFor(all, byFlavour, combos) ? all.map((flavour) => ({ key: uid.current++, flavour })) : [];
  });
  const [added, setAdded] = useState(false);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 100, damping: 26 });
  const crateY = useTransform(p, [0, 1], [80, -80]);
  const crateRotate = useTransform(p, [0, 1], [-6, 4]);
  const panelRadius = useTransform(p, [0, 0.35], [80, 36]);

  const flavours = picks.map((x) => x.flavour);
  const box = boxFor(flavours, byFlavour, combos);
  const count = (flavour: string) => flavours.filter((f) => f === flavour).length;
  // The first pack can be anything; after that, only adds that still make a box
  const canAdd = (flavour: string) => flavours.length < MAX_PACKS && (flavours.length === 0 || boxFor([...flavours, flavour], byFlavour, combos) !== null);
  const withJhola = totals.subtotalPaise + (box?.pricePaise ?? 0);
  const left = Math.max(shippingRules.freeDeliveryFromPaise - withJhola, 0);
  const progress = Math.min(withJhola / shippingRules.freeDeliveryFromPaise, 1);

  const plus = (flavour: string) => canAdd(flavour) && setPicks((o) => [...o, { key: uid.current++, flavour }]);
  const minus = (flavour: string) =>
    setPicks((o) => {
      const i = o.map((x) => x.flavour).lastIndexOf(flavour);
      return i < 0 ? o : [...o.slice(0, i), ...o.slice(i + 1)];
    });

  const addBox = () => {
    if (!box) return;
    add(box);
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
                    {picks.length} of {MAX_PACKS} packs
                  </span>
                  <Lockup />
                </div>
                <ul className="rs-slots" aria-label="Packs in your box">
                  {Array.from({ length: MAX_PACKS }, (_, i) => {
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
            Any two packs, one of each flavour, or up to four of one. Free delivery above {formatRupees(shippingRules.freeDeliveryFromPaise)}.
          </Reveal>

          <ul className="rs-box-rows">
            {families.map((family) => {
              const flavour = flavourSlug(family.lead.slug);
              const lead = family.lead;
              const n = count(flavour);
              return (
                <li key={family.key} className={`rs-box-row rs-tone-${lead.tone}`}>
                  <span className="rs-box-thumb">{lead.images[0] && <img className="rs-pack-shot" src={lead.images[0].url} alt="" />}</span>
                  <span className="rs-box-name">
                    {packFor(lead.slug)?.short ?? lead.name}
                    {lead.tag && <small>{lead.tag}</small>}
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
                    <button type="button" onClick={() => plus(flavour)} disabled={!canAdd(flavour)} aria-label={`One more ${lead.name}`}>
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
                Your box: <b>{box.name}</b> · {box.sizeLabel}
              </>
            ) : picks.length === 1 ? (
              "Add one more: the smallest box is two packs."
            ) : (
              "Tap + to drop packs into your box."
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
            <Magnetic className="rs-btn" onClick={addBox} ariaLabel={box ? undefined : "Add at least two packs to your box first"}>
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
                    `ADD ${picks.length} PACKS · ${formatRupees(box.pricePaise)}`
                  ) : picks.length === 1 ? (
                    "PICK ONE MORE"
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
