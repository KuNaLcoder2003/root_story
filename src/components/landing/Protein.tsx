"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { CountUp, EASE, Magnetic, Reveal } from "./motion";
import { Arrow } from "./icons";
import { useStore } from "@/components/store";

/* "12g. Next question." — the number counts up and slides across as you scroll */

export function Protein() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { showProduct } = useStore();

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const numX = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  const bgY = useTransform(scrollYProgress, [0, 1], ["-20%", "20%"]);

  return (
    <section className="rs-section" id="protein" ref={ref} aria-labelledby="protein-title">
      <motion.div
        className="rs-protein"
        initial={reduce ? false : { opacity: 0, y: 60, scale: 0.96 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 1, ease: EASE }}
      >
        <motion.span className="rs-protein-ghost" style={reduce ? undefined : { y: bgY }} aria-hidden="true">
          12
        </motion.span>

        <div className="rs-protein-copy">
          <motion.h2 id="protein-title" className="rs-h2" initial={reduce ? false : "hidden"} whileInView="show" viewport={{ once: true, amount: 0.4 }}>
            <motion.span className="rs-protein-num" style={reduce ? undefined : { x: numX }}>
              <CountUp to={12} suffix="g." />
            </motion.span>
            <span className="rs-mask rs-h-line rs-accent">
              <motion.span
                variants={{ hidden: { y: "115%" }, show: { y: "0%", transition: { delay: 0.9, duration: 0.9, ease: EASE } } }}
              >
                Next question.
              </motion.span>
            </span>
          </motion.h2>
          <Reveal as="p" className="rs-lead" delay={0.3}>
            Plant protein in every 35g pack of roasted edamame, for ₹49.* No gym-bro tub required.
          </Reveal>
        </div>

        <Reveal className="rs-protein-ctas" delay={0.45}>
          <Magnetic className="rs-btn rs-btn-ink" onClick={() => showProduct({ slug: "jaipuri-masala-edamame", category: "edamame" })}>
            SHOP PROTEIN SNACKS
          </Magnetic>
          <a className="rs-link" href="#learn">
            HOW EDAMAME COMPARES WITH CHANA, PEANUTS AND MAKHANA <Arrow />
          </a>
          <p className="rs-fine">*Protein and nutrition figures are targets until lab-verified.</p>
        </Reveal>
      </motion.div>
    </section>
  );
}
