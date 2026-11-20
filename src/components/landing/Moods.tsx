"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MOODS } from "./content";
import { formatRupees } from "@/lib/money";
import type { Product } from "@/lib/types";
import { EASE, Reveal, SectionHeading } from "./motion";
import { Arrow } from "./icons";
import { useStore } from "@/components/store";

/* Shop by mood: pick a moment, the suggestion card morphs to match */

export function Moods({ products }: { products: Product[] }) {
  const moods = MOODS.filter((m) => products.some((p) => p.slug === m.slug));
  const [moodId, setMoodId] = useState(moods[0]?.id ?? "");
  const reduce = useReducedMotion();
  const { add, showProduct } = useStore();
  const mood = moods.find((m) => m.id === moodId) ?? moods[0];
  const item = mood ? products.find((p) => p.slug === mood.slug) : undefined;
  if (!mood) return null;

  return (
    <section className="rs-section" id="moods" aria-labelledby="moods-title">
      <div className="rs-head">
        <SectionHeading id="moods-title" lines={["What's the", "crunch for?"]} />
        <Reveal as="p" delay={0.25}>
          Pick the moment. We'll pick the pack.
        </Reveal>
      </div>

      <Reveal className="rs-moods" delay={0.1}>
        <div className="rs-mood-pills" role="group" aria-label="Choose a mood">
          {moods.map((m) => (
            <button
              key={m.id}
              type="button"
              className="rs-tab rs-mood-pill"
              aria-pressed={m.id === moodId}
              onClick={() => setMoodId(m.id)}
            >
              {m.id === moodId && (
                <motion.span layoutId="rs-mood-pill" className="rs-tab-pill" transition={{ type: "spring", stiffness: 420, damping: 32 }} />
              )}
              <span className="rs-tab-label">{m.label}</span>
            </button>
          ))}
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
                <motion.div
                  className="rs-mood-img"
                  initial={reduce ? false : { rotate: -8, scale: 0.85 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 160, damping: 14, delay: 0.08 }}
                >
                  {item.images[0] && <img src={item.images[0].url} alt="" />}
                </motion.div>
                <div className="rs-mood-copy">
                  <p className="rs-mood-kicker">{mood.label}? Try:</p>
                  <h3>{item.name}</h3>
                  <p className="rs-note">{item.note}</p>
                  <div className="rs-mood-actions">
                    <span className="rs-price">
                      {formatRupees(item.pricePaise)}
                      <small>/ {item.sizeLabel}</small>
                    </span>
                    {item.status === "live" && item.stock > 0 && (
                      <button type="button" className="rs-btn rs-btn-sm" onClick={() => add(item)}>
                        ADD TO JHOLA
                      </button>
                    )}
                    <button type="button" className="rs-link" onClick={() => showProduct(item)}>
                      SEE IT <Arrow />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Reveal>
    </section>
  );
}
