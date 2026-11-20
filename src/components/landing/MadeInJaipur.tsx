"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type Variants } from "framer-motion";
import { ORIGINS } from "./content";
import { EASE, Reveal, SectionHeading } from "./motion";

/* Three origin cards: each photo wipes up out of its frame, then drifts.
   The card watches the viewport and drives its children, because a fully
   clipped element never registers as "in view". */

const cardV: Variants = {
  hidden: { opacity: 0, y: 50 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE, delay: i * 0.12 } }),
};
const wipeV: Variants = {
  hidden: { clipPath: "inset(100% 0% 0% 0%)" },
  show: (i: number) => ({ clipPath: "inset(0% 0% 0% 0%)", transition: { duration: 1.2, ease: EASE, delay: i * 0.12 + 0.1 } }),
};
const zoomV: Variants = {
  hidden: { scale: 1.3 },
  show: (i: number) => ({ scale: 1.12, transition: { duration: 1.6, ease: EASE, delay: i * 0.12 + 0.1 } }),
};

function OriginCard({ origin, index }: { origin: (typeof ORIGINS)[number]; index: number }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);

  return (
    <motion.article
      ref={ref}
      className="rs-origin"
      custom={index}
      variants={cardV}
      initial={reduce ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, amount: 0.25 }}
    >
      <motion.div className="rs-origin-img" variants={wipeV} custom={index}>
        <motion.div className="rs-origin-drift" style={reduce ? undefined : { y }}>
          <motion.img src={origin.img} alt="" loading="lazy" variants={zoomV} custom={index} />
        </motion.div>
      </motion.div>
      <h3>{origin.title}</h3>
      <p>{origin.body}</p>
    </motion.article>
  );
}

export function MadeInJaipur() {
  return (
    <section className="rs-section" id="jaipur" aria-labelledby="jaipur-title">
      <div className="rs-head">
        <SectionHeading id="jaipur-title" lines={["Mandi se seedha,", "chip banke."]} />
        <Reveal as="p" delay={0.25}>
          Jaipur runs on snacks. We grew up on that crunch, then went back to the roots to make it cleaner.
        </Reveal>
      </div>
      <div className="rs-origins">
        {ORIGINS.map((o, i) => (
          <OriginCard key={o.title} origin={o} index={i} />
        ))}
      </div>
    </section>
  );
}
