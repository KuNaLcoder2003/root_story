"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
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
import { NUTRIENTS, packFor } from "./content";
import { formatRupees } from "@/lib/money";
import { CATEGORY_LABEL } from "@/lib/products";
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

/** Quick picks for how many packs; same price per pack, just fewer taps */
const PACK_COUNTS = [1, 3, 6];

export function ProductCard({ product }: { product: Product }) {
  const ref = useRef<HTMLElement>(null);
  const flipBtn = useRef<HTMLButtonElement>(null);
  const backBtn = useRef<HTMLButtonElement>(null);
  const sizeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReducedMotion();
  const { add, highlight, shippingRules } = useStore();
  const [added, setAdded] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [count, setCount] = useState(1);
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

  const pack = packFor(product.slug);
  const isHighlighted = highlight === product.slug;
  const comingSoon = product.status === "waitlist";
  const soldOut = !comingSoon && product.stock <= 0;
  const canBuy = product.status === "live" && !soldOut;
  const counts = product.category === "box" ? [] : PACK_COUNTS.filter((n) => n <= Math.min(product.stock, 20));
  const image = product.images[0];
  const compareAt = product.compareAtPaise && product.compareAtPaise > product.pricePaise ? product.compareAtPaise : null;
  const total = product.pricePaise * count;
  const freeDelivery = product.category === "box" || total >= shippingRules.freeDeliveryFromPaise;
  const badge = pack?.badge ?? (compareAt ? `Save ${formatRupees(compareAt - product.pricePaise)}` : product.tag || null);
  // Combos point to each pack's own label, so only single packs flip
  const hasBack = product.category !== "box" && Boolean(pack || product.facts.length || product.ingredients);

  const addToCart = (quantity: number) => {
    add(product, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  const onSizeKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : counts.length - 1)) % counts.length;
    setCount(counts[next]);
    sizeRefs.current[next]?.focus();
  };

  return (
    <motion.article
      ref={ref}
      data-card={product.slug}
      className={`rs-card rs-tone-${product.tone}${isHighlighted ? " is-highlight" : ""}`}
      variants={cardVariants}
      style={reduce ? undefined : { rotateX: rotX, rotateY: rotY }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      whileHover={reduce ? undefined : { y: -6 }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
      aria-label={product.tag ? `${product.name}, ${product.tag}` : product.name}
    >
      <motion.div
        className="rs-card-inner"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 110, damping: 17, mass: 0.9 }}
      >
        {/* ---------- Front ---------- */}
        <div className="rs-face rs-front" aria-hidden={flipped} inert={flipped}>
          <motion.div className="rs-sheen" style={{ background: sheen }} aria-hidden="true" />
          <div className="rs-card-media">
            {badge && <span className="rs-sticker-badge">{badge}</span>}
            {product.rating !== null ? (
              <span className="rs-rating" aria-label={`Rated ${product.rating} out of 5`}>
                <motion.span
                  className="rs-star"
                  initial={{ scale: 0, rotate: -90 }}
                  whileInView={{ scale: 1, rotate: 0 }}
                  viewport={{ once: true }}
                  transition={{ type: "spring", stiffness: 500, damping: 14, delay: 0.5 }}
                >
                  <Star />
                </motion.span>
                {product.rating}
              </span>
            ) : (
              <span className="rs-rating rs-fresh">New batch</span>
            )}
            <Link href={`/products/${product.slug}`} className="rs-card-img-link" tabIndex={-1} aria-hidden="true">
              <motion.span className="rs-card-drift" style={reduce ? undefined : { y: imgY }}>
                {image && <img className="rs-pack-shot" src={image.url} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}
              </motion.span>
            </Link>
            {hasBack && (
              <button ref={flipBtn} type="button" className="rs-flip" onClick={() => setFlipped(true)} aria-label={`Flip ${product.name} to read the back of the pack`}>
                <FlipIcon /> Flip
              </button>
            )}
          </div>

          <div className="rs-card-body">
            <p className="rs-card-kicker">{pack?.kicker ?? CATEGORY_LABEL[product.category]}</p>
            <h3>
              <Link href={`/products/${product.slug}`} className="rs-card-title-link">
                {product.name}
              </Link>
              {product.tag && <span className="rs-flavour">{product.tag}</span>}
            </h3>
            {product.facts[0] && (
              <p className="rs-card-stat">
                <b>{product.facts[0][1]}</b>
                <span>{product.facts[0][0]}</span>
              </p>
            )}
            {pack ? (
              <ul className="rs-claims">
                {pack.claims.map((c) => (
                  <li key={c}>
                    <Check draw={false} />
                    {c}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rs-note">{product.note}</p>
            )}

            {canBuy && counts.length > 1 && (
              <div className="rs-sizes" role="radiogroup" aria-label="How many packs" style={{ ["--n" as string]: counts.length, ["--i" as string]: counts.indexOf(count) }}>
                <span className="rs-sizes-pill" aria-hidden="true" />
                {counts.map((n, i) => (
                  <button
                    key={n}
                    ref={(el) => {
                      sizeRefs.current[i] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={count === n}
                    tabIndex={count === n ? 0 : -1}
                    onClick={() => setCount(n)}
                    onKeyDown={(e) => onSizeKey(e, i)}
                  >
                    {n === 1 ? "1 pack" : `${n} packs`}
                    <small>{formatRupees(product.pricePaise * n)}</small>
                  </button>
                ))}
              </div>
            )}

            <div className="rs-card-foot">
              <p className="rs-price">
                {formatRupees(total)}
                {compareAt && <s>{formatRupees(compareAt * count)}</s>}
                <small>
                  {count > 1 ? `${formatRupees(product.pricePaise)} a pack` : product.sizeLabel}
                  {canBuy && freeDelivery ? " · ships free" : ""}
                </small>
              </p>
              {comingSoon ? (
                <Link href={`/products/${product.slug}#waitlist`} className="rs-btn rs-btn-sm rs-btn-ghost">
                  JOIN WAITLIST <Arrow />
                </Link>
              ) : soldOut ? (
                <span className="rs-btn rs-btn-sm rs-add-off">SOLD OUT</span>
              ) : (
                <button type="button" className={`rs-btn rs-btn-sm rs-add${added ? " is-added" : ""}`} onClick={() => addToCart(count)}>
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
        </div>

        {/* ---------- Back of the pack ---------- */}
        {hasBack && (
          <motion.div className="rs-face rs-back" aria-hidden={!flipped} inert={!flipped} initial={false} animate={flipped ? "show" : "hidden"}>
            <motion.span className="rs-back-tag" variants={backRow} custom={0}>
              Back of the pack
            </motion.span>
            <motion.h3 variants={backRow} custom={1}>
              {product.name}
            </motion.h3>
            {pack ? (
              <motion.table className="rs-back-table" variants={backRow} custom={2}>
                <thead>
                  <tr>
                    <th scope="col">Per</th>
                    <th scope="col">25g serve</th>
                    <th scope="col">100g</th>
                  </tr>
                </thead>
                <tbody>
                  {NUTRIENTS.map((n) => (
                    <tr key={n.key}>
                      <th scope="row">{n.label}</th>
                      <td>
                        {pack.nutrition[n.key][1].toFixed(n.decimals)} {n.unit}
                      </td>
                      <td>
                        {pack.nutrition[n.key][0].toFixed(n.decimals)} {n.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </motion.table>
            ) : (
              product.facts.length > 0 && (
                <dl className="rs-facts">
                  {product.facts.map(([label, value], i) => (
                    <motion.div key={label} variants={backRow} custom={2 + i}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </motion.div>
                  ))}
                </dl>
              )
            )}
            {product.ingredients && (
              <motion.p className="rs-ingredients" variants={backRow} custom={4}>
                <strong>Ingredients:</strong> {product.ingredients}
              </motion.p>
            )}
            {pack && (
              <>
                <motion.p className="rs-allergens" variants={backRow} custom={5}>
                  {pack.allergens}
                </motion.p>
                <motion.p className="rs-pun" variants={backRow} custom={6}>
                  {pack.pun}
                </motion.p>
              </>
            )}
            <motion.div className="rs-back-actions" variants={backRow} custom={7}>
              <button ref={backBtn} type="button" className="rs-flip rs-flip-back" onClick={() => setFlipped(false)}>
                <FlipIcon /> Flip back
              </button>
              {canBuy && (
                <button type="button" className="rs-btn rs-btn-sm rs-add-back" onClick={() => addToCart(1)}>
                  ADD · {formatRupees(product.pricePaise)}
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </motion.div>
    </motion.article>
  );
}
