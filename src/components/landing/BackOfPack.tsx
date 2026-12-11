"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type Variants } from "framer-motion";
import { COMPARISON, flavourSlug, LABEL_SLUG, NUTRIENTS, packFor, SERVING } from "./content";
import { EASE, Reveal, SectionHeading } from "./motion";
import { Arrow, Check, FlipIcon } from "./icons";
import { WaveBottom, WaveTop } from "./Waves";
import { useStore } from "@/components/store";
import { formatRupees } from "@/lib/money";
import { packLabel } from "@/lib/products";
import type { Product } from "@/lib/types";

/* "Flip us. We dare you." — flip the real pack, read the panel in plain
   English, then a typical chip's label gets struck through beside ours.
   The section takes on the colour of the pack that's showing. */

const list: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.14, delayChildren: 0.2 } } };
const row: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};
const strike: Variants = {
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: 0.55, ease: EASE, delay: 0.35 } },
};

/** A number that tweens from its last value whenever it changes */
function AnimatedNumber({ value, decimals, start }: { value: number; decimals: number; start: boolean }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => v.toFixed(decimals));
  useEffect(() => {
    if (reduce) return void mv.set(value);
    if (!start) return;
    const controls = animate(mv, value, { duration: 0.8, ease: EASE });
    return () => controls.stop();
  }, [value, start, reduce, mv]);
  return (
    <>
      <span className="rs-sr">{value.toFixed(decimals)}</span>
      <motion.span aria-hidden="true">{text}</motion.span>
    </>
  );
}

export function BackOfPack({ products }: { products: Product[] }) {
  const reduce = useReducedMotion();
  const initial = reduce ? false : "hidden";
  const { add } = useStore();
  const labelled = products.filter((p) => packFor(p.slug));
  const [slug, setSlug] = useState(() => (labelled.find((p) => flavourSlug(p.slug) === LABEL_SLUG) ?? labelled[0])?.slug ?? "");
  const [perServe, setPerServe] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [added, setAdded] = useState(false);
  const decodeRef = useRef<HTMLDivElement>(null);
  const decodeSeen = useInView(decodeRef, { once: true, amount: 0.35 });

  const product = labelled.find((p) => p.slug === slug) ?? labelled[0];
  const pack = product ? packFor(product.slug) : undefined;
  const front = product?.images[0];
  const back = product?.images[1];
  const max = (key: (typeof NUTRIENTS)[number]["key"]) => Math.max(...labelled.map((p) => packFor(p.slug)?.nutrition[key][0] ?? 0));
  const canBuy = product?.status === "live" && product.stock > 0;

  const addProduct = () => {
    if (!product) return;
    add(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <section className={`rs-label-sec rs-tone-${product?.tone ?? "green"}`} id="back" aria-labelledby="back-title">
      <WaveTop flip />
      <div className="rs-label-inner">
        <div className="rs-head">
          <div>
            <p className="rs-kicker">Back of the pack</p>
            <SectionHeading id="back-title" lines={["Flip us.", "We dare you."]} />
          </div>
          <Reveal as="p" delay={0.2}>
            Most snack labels need a magnifying glass. Ours are printed big on the back, and here they are in full.
          </Reveal>
        </div>

        {product && pack && (
          <div className="rs-label-grid">
            <Reveal className="rs-label-pack">
              <div className="rs-label-pills" role="group" aria-label="Choose a snack">
                {labelled.map((p) => (
                  <button key={p.id} type="button" className="rs-tab" aria-pressed={p.slug === product.slug} onClick={() => setSlug(p.slug)}>
                    {p.slug === product.slug && <motion.span layoutId="rs-label-pill" className="rs-tab-pill" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                    <span className="rs-tab-label">{packFor(p.slug)?.short ?? p.name}</span>
                  </button>
                ))}
              </div>

              <div className="rs-label-stage">
                {canBuy && (
                  <div className="rs-sticker rs-sticker-price" aria-hidden="true">
                    <span>
                      <b>{formatRupees(product.pricePaise)}</b>
                      <small>{packLabel(product)}</small>
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  className="rs-flipper"
                  onClick={() => back && setFlipped((f) => !f)}
                  aria-pressed={flipped}
                  aria-label={back ? `Flip the ${product.name} pack to read the ${flipped ? "front" : "back"}` : `${product.name} pack`}
                >
                  <motion.span
                    className="rs-flipper-inner"
                    animate={{ rotateY: flipped && back ? 180 : 0 }}
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 15, mass: 1 }}
                  >
                    <span className="rs-flipper-side">{front && <img className="rs-pack-shot" src={front.url} alt={front.alt} />}</span>
                    {back && (
                      <span className="rs-flipper-side rs-flipper-back">
                        <img className="rs-pack-shot" src={back.url} alt={back.alt} />
                      </span>
                    )}
                  </motion.span>
                </button>
              </div>
              {back && (
                <p className="rs-flip-hint">
                  <FlipIcon /> Tap the pack to flip it
                </p>
              )}
            </Reveal>

            <Reveal className="rs-decode-wrap" delay={0.15}>
              <div className="rs-ticket-frame">
              <div className="rs-decode rs-ticket" ref={decodeRef}>
                <div className="rs-decode-head">
                  <div>
                    <h3>Nutrition, decoded</h3>
                    <p>
                      {product.name}
                      {product.tag ? ` · ${product.tag}` : ""}
                    </p>
                  </div>
                  <div className="rs-unit-switch" role="group" aria-label="Show values">
                    {[true, false].map((serve) => (
                      <button key={String(serve)} type="button" className="rs-tab" aria-pressed={perServe === serve} onClick={() => setPerServe(serve)}>
                        {perServe === serve && <motion.span layoutId="rs-unit-pill" className="rs-tab-pill" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                        <span className="rs-tab-label">{serve ? "Per 25g" : "Per 100g"}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <ul className="rs-nutri">
                  {NUTRIENTS.map((n) => {
                    const [per100, serve] = pack.nutrition[n.key];
                    const top = max(n.key);
                    const flag = pack.flags[n.key];
                    return (
                      <li key={n.key}>
                        <span className="rs-nutri-name">
                          {n.label}
                          {flag && <span className="rs-nutri-flag">{flag}</span>}
                        </span>
                        <span className="rs-nutri-val">
                          <AnimatedNumber value={perServe ? serve : per100} decimals={n.decimals} start={decodeSeen} />
                          <small>{n.unit}</small>
                        </span>
                        <span className="rs-nutri-bar" aria-hidden="true">
                          <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: decodeSeen && top ? per100 / top : 0 }} transition={{ duration: 0.9, ease: EASE }} />
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <p className="rs-fine">Bars compare our three snacks, per 100g. One {SERVING}.</p>
                <p className="rs-decode-text">
                  <b>Ingredients:</b> {product.ingredients}
                </p>
                <p className="rs-decode-text">
                  <b>Allergens:</b> {pack.allergens}
                </p>
                {canBuy && (
                  <div className="rs-decode-cta">
                    <button type="button" className={`rs-btn rs-add${added ? " is-added" : ""}`} onClick={addProduct}>
                      {added ? (
                        <span className="rs-add-inner">
                          ADDED <Check />
                        </span>
                      ) : (
                        <span className="rs-add-inner">ADD {packFor(product.slug)?.short.toUpperCase() ?? "TO JHOLA"}</span>
                      )}
                    </button>
                    <span className="rs-price">
                      {formatRupees(product.pricePaise)}
                      {product.compareAtPaise && product.compareAtPaise > product.pricePaise && <s>{formatRupees(product.compareAtPaise)}</s>}
                      <small>for {packLabel(product)}</small>
                    </span>
                  </div>
                )}
              </div>
              </div>
            </Reveal>
          </div>
        )}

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

        <Reveal as="p" className="rs-still">
          Still reading the back? Respect.{" "}
          <a href="#shop">
            Now go eat <Arrow />
          </a>
        </Reveal>
      </div>
      <WaveBottom flip />
    </section>
  );
}
