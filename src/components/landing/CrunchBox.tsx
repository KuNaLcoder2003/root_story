"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, useTransform, type Variants } from "framer-motion";
import { CountUp, EASE, Magnetic, Reveal, SectionHeading } from "./motion";
import { Check } from "./icons";
import { useStore } from "@/components/store";
import type { Product, Tone } from "@/lib/types";

/* The First Crunch Box: navy panel, box image rises and rotates with scroll,
   the packs tick in one by one. Contents come from the box's "facts"-style
   description; the four snacks are listed from the live catalogue. */

const list: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.3 } } };
const item: Variants = {
  hidden: { opacity: 0, x: -20 },
  show: { opacity: 1, x: 0, transition: { duration: 0.6, ease: EASE } },
};
const dot: Variants = {
  hidden: { scale: 0 },
  show: { scale: 1, transition: { type: "spring", stiffness: 600, damping: 14 } },
};

export function CrunchBox({ box, contents }: { box: Product; contents: { name: string; tone: Tone }[] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { add } = useStore();
  const [added, setAdded] = useState(false);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 100, damping: 26 });
  const imgY = useTransform(p, [0, 1], [80, -80]);
  const imgRotate = useTransform(p, [0, 1], [-6, 4]);
  const panelRadius = useTransform(p, [0, 0.35], [80, 36]);

  const available = box.status === "live" && box.stock > 0;
  const getBox = () => {
    if (!available) return;
    add(box);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2000);
  };

  return (
    <section className="rs-section rs-section-wide" id="box" ref={ref} aria-labelledby="box-title">
      <motion.div className="rs-box" style={reduce ? undefined : { borderRadius: panelRadius }}>
        <div className="rs-box-media">
          <motion.div className="rs-box-frame" style={reduce ? undefined : { y: imgY, rotate: imgRotate }}>
            {box.images[0] && <img src={box.images[0].url} alt={box.images[0].alt} loading="lazy" />}
          </motion.div>
        </div>

        <div className="rs-box-copy">
          <Reveal>
            <span className="rs-pill">New here? Start here</span>
          </Reveal>
          <SectionHeading id="box-title" lines={["The First", "Crunch Box"]} />
          <Reveal as="p" className="rs-lead" delay={0.2}>
            {box.note}
          </Reveal>

          {contents.length > 0 && (
            <motion.ul className="rs-box-list" variants={list} initial={reduce ? false : "hidden"} whileInView="show" viewport={{ once: true, amount: 0.5 }}>
              {contents.map((c) => (
                <motion.li key={c.name} variants={item}>
                  <motion.span className={`rs-dot rs-tone-${c.tone}`} variants={dot} aria-hidden="true" />
                  {c.name}
                </motion.li>
              ))}
            </motion.ul>
          )}

          <Reveal className="rs-box-buy" delay={0.3}>
            <p className="rs-box-price">
              <CountUp to={Math.round(box.pricePaise / 100)} prefix="₹" duration={1.2} />
              <small>with free delivery</small>
            </p>
            <Magnetic className="rs-btn" onClick={getBox} ariaLabel={available ? undefined : "Sold out"}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={added ? "y" : "n"}
                  className="rs-add-inner"
                  initial={{ y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -14, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                >
                  {!available ? "SOLD OUT" : added ? (
                    <>
                      IN YOUR JHOLA <Check />
                    </>
                  ) : (
                    "GET THE BOX"
                  )}
                </motion.span>
              </AnimatePresence>
            </Magnetic>
          </Reveal>
        </div>
      </motion.div>
    </section>
  );
}
