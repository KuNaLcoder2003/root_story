"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type Variants } from "framer-motion";
import { packFor } from "./content";
import { EASE, Reveal, SectionHeading } from "./motion";
import { Arrow } from "./icons";
import { WaveBottom, WaveTop } from "./Waves";
import { useStore } from "@/components/store";
import type { Product } from "@/lib/types";

/* Rooted in Jaipur. Raised on crunch. — one card per snack: the mascot from
   the back of the pack wipes up out of its frame, then drifts. The card
   watches the viewport and drives its children, because a fully clipped
   element never registers as "in view". */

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
  show: (i: number) => ({ scale: 1, transition: { duration: 1.6, ease: EASE, delay: i * 0.12 + 0.1 } }),
};

function MascotCard({ product, index }: { product: Product; index: number }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { showProduct } = useStore();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  const pack = packFor(product.slug);
  if (!pack) return null;

  return (
    <motion.article
      ref={ref}
      className={`rs-mascot-card rs-tone-${product.tone}`}
      custom={index}
      variants={cardV}
      initial={reduce ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, amount: 0.25 }}
    >
      <div className="rs-mascot-ticket rs-ticket">
        <motion.div className="rs-mascot-img" variants={wipeV} custom={index}>
          <motion.div className="rs-mascot-drift" style={reduce ? undefined : { y }}>
            <motion.img src={pack.mascot} alt={`${pack.short} mascot: “${pack.pun}”`} loading="lazy" variants={zoomV} custom={index} />
          </motion.div>
        </motion.div>
        <h3>
          {product.name}
          {product.tag && <span>{product.tag}</span>}
        </h3>
        <p>{pack.story}</p>
        <button type="button" className="rs-link" onClick={() => showProduct(product)}>
          MEET {pack.short.toUpperCase()} <Arrow />
        </button>
      </div>
    </motion.article>
  );
}

export function Story({ products }: { products: Product[] }) {
  const cast = products.filter((p) => packFor(p.slug));
  return (
    <section className="rs-story" id="story" aria-labelledby="story-title">
      <WaveTop />
      <div className="rs-story-inner">
        <div className="rs-head">
          <div>
            <p className="rs-kicker">Our story</p>
            <SectionHeading id="story-title" lines={["Rooted in Jaipur.", "Raised on crunch."]} />
          </div>
          <Reveal as="p" delay={0.25}>
            Jaipur runs on snacks. We grew up on that crunch, then went back to the roots to make it cleaner: no maida, no palm oil, and a back of the pack
            you can actually read.
          </Reveal>
        </div>
        {cast.length > 0 && (
          <div className="rs-mascots">
            {cast.map((p, i) => (
              <MascotCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </div>
      <WaveBottom />
    </section>
  );
}
