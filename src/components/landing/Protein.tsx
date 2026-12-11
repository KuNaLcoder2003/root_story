"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { CountUp, EASE, Magnetic, Reveal } from "./motion";
import { packFor } from "./content";
import { Arrow } from "./icons";
import { useStore } from "@/components/store";
import { formatRupees } from "@/lib/money";
import { packLabel } from "@/lib/products";
import type { Product } from "@/lib/types";

/* "42g. Next question." — the number counts up and slides across as you scroll */

export function Protein({ product }: { product: Product }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { add, showProduct } = useStore();
  const pack = packFor(product.slug);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const numX = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  const bgY = useTransform(scrollYProgress, [0, 1], ["-20%", "20%"]);

  if (!pack) return null;
  const [per100, perServe] = pack.nutrition.protein;
  const canBuy = product.status === "live" && product.stock > 0;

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
          {Math.round(per100)}
        </motion.span>

        <div className="rs-protein-copy">
          <motion.h2 id="protein-title" className="rs-h2" initial={reduce ? false : "hidden"} whileInView="show" viewport={{ once: true, amount: 0.4 }}>
            <motion.span className="rs-protein-num" style={reduce ? undefined : { x: numX }}>
              <CountUp to={Math.round(per100)} suffix="g." />
            </motion.span>
            <span className="rs-mask rs-h-line rs-accent">
              <motion.span variants={{ hidden: { y: "115%" }, show: { y: "0%", transition: { delay: 0.9, duration: 0.9, ease: EASE } } }}>
                <em>Next question.</em>
              </motion.span>
            </span>
          </motion.h2>
        </div>

        <Reveal className="rs-protein-ctas" delay={0.3}>
          <p className="rs-lead">
            That&apos;s per 100g of roasted {product.name}, so a 25g handful gives you {perServe}g. No gym-bro tub required.
          </p>
          {canBuy ? (
            <Magnetic className="rs-btn" onClick={() => add(product)}>
              ADD {packLabel(product).toUpperCase()} · {formatRupees(product.pricePaise)}
            </Magnetic>
          ) : (
            <Magnetic className="rs-btn" onClick={() => showProduct(product)}>
              SEE {product.name.toUpperCase()}
            </Magnetic>
          )}
          <a className="rs-link" href="#back">
            SEE ALL THREE LABELS <Arrow />
          </a>
          <p className="rs-fine">From the nutrition table on the pack.</p>
        </Reveal>
      </motion.div>
    </section>
  );
}
