"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import { COMPARISON } from "./content";
import { EASE, Reveal, SectionHeading } from "./motion";
import { Arrow, Check } from "./icons";

/* "Flip us. We dare you." — a typical chip's label gets struck through,
   ours rises in beside it. */

const list: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.14, delayChildren: 0.2 } } };
const row: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};
const strike: Variants = {
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: 0.55, ease: EASE, delay: 0.35 } },
};

export function BackOfPack() {
  const reduce = useReducedMotion();
  const initial = reduce ? false : "hidden";

  return (
    <section className="rs-section rs-back-of-pack" id="back" aria-labelledby="back-title">
      <div className="rs-split">
        <div className="rs-split-copy">
          <SectionHeading id="back-title" lines={["Flip us.", "We dare you."]} />
          <Reveal as="p" className="rs-lead" delay={0.2}>
            Most snack labels need a magnifying glass and a chemistry degree. Ours fits on the front, in big type.
          </Reveal>
          <Reveal delay={0.3}>
            <a className="rs-link" href="#shop">
              SEE EVERY INGREDIENT WE USE <Arrow />
            </a>
          </Reveal>
        </div>

        <div className="rs-compare">
          <motion.div
            className="rs-compare-card rs-compare-them"
            initial={reduce ? false : { opacity: 0, y: 40, rotate: -2 }}
            whileInView={{ opacity: 1, y: 0, rotate: -1.5 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.9, ease: EASE }}
          >
            <h3>A typical masala chip</h3>
            <motion.dl variants={list} initial={initial} whileInView="show" viewport={{ once: true, amount: 0.5 }}>
              {COMPARISON.map((c) => (
                <motion.div key={c.label} variants={row}>
                  <dt>{c.label}</dt>
                  <dd>
                    <span className="rs-struck">
                      {c.typical}
                      <motion.span className="rs-strike" variants={strike} aria-hidden="true" />
                    </span>
                  </dd>
                </motion.div>
              ))}
            </motion.dl>
          </motion.div>

          <motion.div
            className="rs-compare-card rs-compare-us"
            initial={reduce ? false : { opacity: 0, y: 80, rotate: 4 }}
            whileInView={{ opacity: 1, y: 0, rotate: 1.5 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ type: "spring", stiffness: 90, damping: 16, delay: 0.25 }}
          >
            <h3>The Root Story</h3>
            <motion.dl variants={list} initial={initial} whileInView="show" viewport={{ once: true, amount: 0.5 }}>
              {COMPARISON.map((c) => (
                <motion.div key={c.label} variants={row}>
                  <dt>{c.label}</dt>
                  <dd>
                    <span className="rs-tick">
                      <Check />
                    </span>
                    {c.ours}
                  </dd>
                </motion.div>
              ))}
            </motion.dl>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
