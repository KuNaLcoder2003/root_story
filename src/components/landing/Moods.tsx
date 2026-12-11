"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MOODS } from "./content";
import { formatRupees } from "@/lib/money";
import { packLabel } from "@/lib/products";
import type { Product } from "@/lib/types";
import { EASE, Reveal, SectionHeading } from "./motion";
import { Arrow, Check } from "./icons";
import { useStore } from "@/components/store";
import { WaveBottom, WaveTop } from "./Waves";

/* Craving finder: pick a moment, the suggestion card morphs to match */

export function Moods({ products }: { products: Product[] }) {
  const moods = MOODS.filter((m) => products.some((p) => p.slug === m.slug));
  const [moodId, setMoodId] = useState(moods[0]?.id ?? "");
  const [added, setAdded] = useState(false);
  const reduce = useReducedMotion();
  const { add, showProduct } = useStore();
  const mood = moods.find((m) => m.id === moodId) ?? moods[0];
  const item = mood ? products.find((p) => p.slug === mood.slug) : undefined;
  if (!mood) return null;

  const addItem = (p: Product) => {
    add(p);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <section className="rs-finder" id="finder" aria-labelledby="finder-title">
      <WaveTop />
      <div className="rs-finder-inner">
        <div>
          <p className="rs-kicker">Craving finder</p>
          <SectionHeading id="finder-title" lines={["What's the", "crunch for?"]} />
          <Reveal as="p" className="rs-lead" delay={0.2}>
            Pick the moment. We&apos;ll pick the pack.
          </Reveal>
          <Reveal className="rs-mood-pills" delay={0.1}>
            <div role="group" aria-label="Choose a moment">
              {moods.map((m) => (
                <button key={m.id} type="button" className="rs-tab rs-mood-pill" aria-pressed={m.id === moodId} onClick={() => setMoodId(m.id)}>
                  {m.id === moodId && <motion.span layoutId="rs-mood-pill" className="rs-tab-pill" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                  <span className="rs-tab-label">{m.label}</span>
                </button>
              ))}
            </div>
          </Reveal>
        </div>

        <div className="rs-mood-stage" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            {item && (
              <motion.div
                key={mood.id}
                className={`rs-mood-card rs-tone-${item.tone}`}
                initial={reduce ? false : { opacity: 0, y: 30, scale: 0.97, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -20, scale: 0.98, filter: "blur(6px)" }}
                transition={{ duration: 0.5, ease: EASE }}
              >
                <div className="rs-ticket-frame">
                <div className="rs-mood-ticket rs-ticket">
                  <motion.div
                    className="rs-mood-img"
                    initial={reduce ? false : { rotate: -8, scale: 0.85 }}
                    animate={{ rotate: 0, scale: 1 }}
                    transition={{ type: "spring", stiffness: 160, damping: 14, delay: 0.08 }}
                  >
                    {item.images[0] && <img className="rs-pack-shot" src={item.images[0].url} alt="" />}
                  </motion.div>
                  <div className="rs-mood-copy">
                    <p className="rs-mood-kicker">{mood.label}? Try</p>
                    <h3>
                      {item.name}
                      {item.tag && <span className="rs-flavour">{item.tag}</span>}
                    </h3>
                    <p className="rs-mood-why">{mood.why}</p>
                    <div className="rs-mood-actions">
                      <span className="rs-price">
                        {formatRupees(item.pricePaise)}
                        <small>for {packLabel(item)}</small>
                      </span>
                      {item.status === "live" && item.stock > 0 && (
                        <button type="button" className={`rs-btn rs-btn-sm rs-add${added ? " is-added" : ""}`} onClick={() => addItem(item)}>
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
                                  ADDED <Check />
                                </>
                              ) : (
                                "ADD TO JHOLA"
                              )}
                            </motion.span>
                          </AnimatePresence>
                        </button>
                      )}
                      <button type="button" className="rs-link" onClick={() => showProduct(item)}>
                        SEE IT <Arrow />
                      </button>
                    </div>
                  </div>
                </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <WaveBottom />
    </section>
  );
}
