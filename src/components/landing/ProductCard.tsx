"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";
import Link from "next/link";
import { DRAFT_NOTE } from "./content";
import { formatRupees } from "@/lib/money";
import { isSnack } from "@/lib/products";
import type { Product } from "@/lib/types";
import { EASE } from "./motion";
import { Arrow, Check, FlipIcon, Star } from "./icons";
import { useStore } from "@/components/store";

// No blur filter here: a filter on the card would flatten the 3D flip
export const cardVariants: Variants = {
  hidden: { opacity: 0, y: 70, rotate: -2, scale: 0.96 },
  show: { opacity: 1, y: 0, rotate: 0, scale: 1, transition: { duration: 0.85, ease: EASE } },
  exit: { opacity: 0, y: -24, scale: 0.97, transition: { duration: 0.25 } },
};

const backRow: Variants = {
  hidden: { opacity: 0, x: 16 },
  show: (i: number) => ({ opacity: 1, x: 0, transition: { delay: 0.25 + i * 0.06, duration: 0.5, ease: EASE } }),
};

export function ProductCard({ product }: { product: Product }) {
  const ref = useRef<HTMLElement>(null);
  const flipBtn = useRef<HTMLButtonElement>(null);
  const backBtn = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();
  const { add, highlight } = useStore();
  const [added, setAdded] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const prevFlipped = useRef(flipped);

  // Image drifts inside its frame while the card crosses the viewport
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);

  // Cursor tilt + moving sheen
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rotY = useSpring(useTransform(mx, [0, 1], [-7, 7]), { stiffness: 200, damping: 20 });
  const rotX = useSpring(useTransform(my, [0, 1], [6, -6]), { stiffness: 200, damping: 20 });
  const sx = useTransform(mx, (v) => `${v * 100}%`);
  const sy = useTransform(my, (v) => `${v * 100}%`);
  const sheen = useMotionTemplate`radial-gradient(420px circle at ${sx} ${sy}, rgba(255,255,255,.55), transparent 45%)`;

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };
  const onLeave = () => {
    mx.set(0.5);
    my.set(0.5);
  };

  // Keep keyboard focus on the face that's showing
  useEffect(() => {
    if (prevFlipped.current === flipped) return;
    prevFlipped.current = flipped;
    const t = window.setTimeout(() => (flipped ? backBtn.current : flipBtn.current)?.focus({ preventScroll: true }), 50);
    return () => window.clearTimeout(t);
  }, [flipped]);

  const addToCart = () => {
    add(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  const isHighlighted = highlight === product.slug;
  const comingSoon = product.status === "waitlist";
  const soldOut = !comingSoon && product.stock <= 0;
  const image = product.images[0];

  return (
    <motion.article
      ref={ref}
      className={`rs-card rs-tone-${product.tone}${isHighlighted ? " is-highlight" : ""}`}
      variants={cardVariants}
      style={reduce ? undefined : { rotateX: rotX, rotateY: rotY }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      whileHover={reduce ? undefined : { y: -6 }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
      aria-label={product.name}
    >
      <motion.div
        className="rs-card-inner"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 110, damping: 17, mass: 0.9 }}
      >
        {/* ---------- Front ---------- */}
        <div className="rs-face rs-front" aria-hidden={flipped} inert={flipped}>
          {!reduce && <motion.div className="rs-sheen" style={{ background: sheen }} aria-hidden="true" />}
          <div className="rs-card-top">
            <span className="rs-tag">{product.tag}</span>
            {product.rating !== undefined ? (
              <span className="rs-rating" aria-label={`Rated ${product.rating} out of 5`}>
                {product.rating}
                <motion.span
                  className="rs-star"
                  initial={{ scale: 0, rotate: -90 }}
                  whileInView={{ scale: 1, rotate: 0 }}
                  viewport={{ once: true }}
                  transition={{ type: "spring", stiffness: 500, damping: 14, delay: 0.5 }}
                >
                  <Star />
                </motion.span>
              </span>
            ) : (
              <span className="rs-fresh">New batch</span>
            )}
          </div>
          <div className="rs-card-img">
            <Link href={`/products/${product.slug}`} className="rs-card-img-link" tabIndex={-1} aria-hidden="true">
              {image && (
                <motion.img
                  src={image.url}
                  alt={image.alt || (isSnack(product.category) ? `${product.name} pack` : `${product.name} peanut butter`)}
                  loading="lazy"
                  style={{ y: imgY }}
                  onError={(e) => (e.currentTarget.style.visibility = "hidden")}
                />
              )}
            </Link>
            <button ref={flipBtn} type="button" className="rs-flip" onClick={() => setFlipped(true)} aria-label={`Flip ${product.name} to read the back of the pack`}>
              <FlipIcon /> Flip
            </button>
          </div>
          <h3>
            <Link href={`/products/${product.slug}`} className="rs-card-title-link">
              {product.name}
            </Link>
          </h3>
          <p className="rs-note">{product.note}</p>
          <div className="rs-card-foot">
            <span className="rs-price">
              {formatRupees(product.pricePaise)}
              <small>/ {product.sizeLabel}</small>
            </span>
            {comingSoon ? (
              <Link href={`/products/${product.slug}#waitlist`} className="rs-add">
                JOIN WAITLIST <Arrow />
              </Link>
            ) : soldOut ? (
              <span className="rs-add rs-add-off">SOLD OUT</span>
            ) : (
            <button type="button" className={`rs-add${added ? " is-added" : ""}`} onClick={addToCart}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={added ? "added" : "add"}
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
                    <>
                      ADD TO JHOLA <Arrow />
                    </>
                  )}
                </motion.span>
              </AnimatePresence>
            </button>
            )}
          </div>
        </div>

        {/* ---------- Back of the pack ---------- */}
        <motion.div
          className="rs-face rs-back"
          aria-hidden={!flipped}
          inert={!flipped}
          initial={false}
          animate={flipped ? "show" : "hidden"}
        >
          <motion.span className="rs-tag" variants={backRow} custom={0}>
            Back of the pack
          </motion.span>
          <motion.h3 variants={backRow} custom={1}>
            {product.name}
          </motion.h3>
          <motion.p className="rs-ingredients" variants={backRow} custom={2}>
            <strong>Ingredients:</strong> {product.ingredients}
          </motion.p>
          <dl className="rs-facts">
            {product.facts.map(([label, value], i) => (
              <motion.div key={label} variants={backRow} custom={3 + i}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </motion.div>
            ))}
          </dl>
          <motion.p className="rs-draft" variants={backRow} custom={8}>
            {DRAFT_NOTE}
          </motion.p>
          <motion.button ref={backBtn} type="button" className="rs-flip rs-flip-back" onClick={() => setFlipped(false)} variants={backRow} custom={9}>
            <FlipIcon /> Flip back
          </motion.button>
        </motion.div>
      </motion.div>
    </motion.article>
  );
}
