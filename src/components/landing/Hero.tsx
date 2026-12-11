"use client";

import { useRef, useState, type PointerEvent } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { HERO_FACTS, RATING_SUMMARY } from "./content";
import { CountUp, EASE, Magnetic, SplitReveal } from "./motion";
import { Arrow, Lockup, Star, TruckIcon, VegMark } from "./icons";
import { useStore } from "@/components/store";
import { formatRupees } from "@/lib/money";
import { packLabel } from "@/lib/products";
import type { Product, Tone } from "@/lib/types";

/* The hero is the front of the pack: candy stripes, a label card for the
   headline, the walking-snack packs on the right. Letter reveal, cursor tilt,
   idle float and scroll parallax as before; hovering a pack repaints the hero
   in that flavour. */

const FAN = ["rs-pouch-centre", "rs-pouch-left", "rs-pouch-right"];

/** `cheapest` is the lowest-priced option on sale, for the "from" sticker */
export function Hero({ packs, starter, cheapest }: { packs: Product[]; starter: Product | null; cheapest: Product | null }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;
  const { add, showProduct, shippingRules } = useStore();
  const fan = packs.slice(0, 3);
  const [tone, setTone] = useState<Tone>(fan[0]?.tone ?? "green");
  const [front, setFront] = useState(fan[0]?.slug ?? "");

  // 0 when the hero top hits the viewport top, 1 when the hero has scrolled out
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });

  // Headline lines drift apart; the label card rises, blurs and fades
  const line1X = useTransform(p, [0, 1], ["0%", "-7%"]);
  const line2X = useTransform(p, [0, 1], ["0%", "7%"]);
  const cardY = useTransform(p, [0, 1], [0, -160]);
  const cardOpacity = useTransform(p, [0, 0.5], [1, 0]);
  const cardBlur = useTransform(p, [0, 0.5], [0, 10]);
  const cardFilter = useMotionTemplate`blur(${cardBlur}px)`;

  // The packs rise, push toward the viewer and tilt a touch
  const fanY = useTransform(p, [0, 1], [0, -240]);
  const fanScale = useTransform(p, [0, 1], [1, 1.25]);
  const fanRotate = useTransform(p, [0, 1], [0, -4]);

  // Glows drift at different speeds for depth
  const glowA = useTransform(p, [0, 1], [0, -320]);
  const glowB = useTransform(p, [0, 1], [0, -140]);

  // Cursor tilt (mouse only)
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotY = useSpring(useTransform(mx, [-0.5, 0.5], [-6, 6]), { stiffness: 120, damping: 18 });
  const rotX = useSpring(useTransform(my, [-0.5, 0.5], [5, -5]), { stiffness: 120, damping: 18 });
  const shiftX = useSpring(useTransform(mx, [-0.5, 0.5], [-18, 18]), { stiffness: 120, damping: 20 });

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const focusPack = (pack: Product) => {
    setTone(pack.tone);
    setFront(pack.slug);
  };

  const starterLive = starter?.status === "live" && starter.stock > 0 ? starter : null;

  return (
    <section className={`rs-hero rs-tone-${tone}`} id="top" ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} aria-labelledby="hero-title">
      <motion.div className="rs-glow rs-glow-a" style={reduce ? undefined : { y: glowA }} aria-hidden="true" />
      <motion.div className="rs-glow rs-glow-b" style={reduce ? undefined : { y: glowB }} aria-hidden="true" />
      <div className="rs-stripes" aria-hidden="true" />

      <div className="rs-hero-inner">
        <div className="rs-hero-logo" aria-hidden="true">
          <Lockup inline />
        </div>

        <motion.div className="rs-hero-card-move" style={reduce ? undefined : { y: cardY, opacity: cardOpacity }}>
          <div className="rs-hero-card-wrap">
            <motion.div className="rs-hero-card rs-ticket" style={reduce ? undefined : { filter: cardFilter }}>
              <div className="rs-hero-card-top">
                <p className="rs-kicker">Plant protein snacks</p>
                <VegMark />
              </div>

              <h1 className="rs-hero-title" id="hero-title">
                <motion.span className="rs-line" style={reduce ? undefined : { x: line1X }}>
                  <SplitReveal text="Crunch more." delay={0.15} />
                </motion.span>
                <motion.span className="rs-line" style={reduce ? undefined : { x: line2X }}>
                  <SplitReveal text="Regret" delay={0.5} />{" "}
                  <em className="rs-squiggle-word">
                    <SplitReveal text="nothing." delay={0.67} />
                    <svg className="rs-squiggle" viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true">
                      <motion.path
                        d="M4 16 C 40 4, 70 22, 110 12 S 180 4, 220 14 S 280 18, 296 8"
                        initial={reduce ? false : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ delay: 1.45, duration: 0.9, ease: EASE }}
                      />
                    </svg>
                  </em>
                </motion.span>
              </h1>

              <motion.div
                initial={reduce ? false : { opacity: 0, y: 16, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ delay: 0.95, duration: 0.9, ease: EASE }}
              >
                <p className="rs-hero-sub">
                  Roasted edamame with 42g protein, crispy spinach chips and popped jowar puffs. No maida, no palm oil, made in small batches.
                </p>
                <div className="rs-hero-ctas">
                  <Magnetic className="rs-btn" href="#shop">
                    SHOP THE SNACKS <Arrow />
                  </Magnetic>
                  {starterLive ? (
                    <Magnetic className="rs-btn rs-btn-ghost" onClick={() => add(starterLive)}>
                      TRY ALL 3 · {formatRupees(starterLive.pricePaise)}
                    </Magnetic>
                  ) : (
                    <Magnetic className="rs-btn rs-btn-ghost" href="#box">
                      BUILD A BOX
                    </Magnetic>
                  )}
                </div>
                <p className="rs-hero-proof">
                  {RATING_SUMMARY && (
                    <span>
                      <span className="rs-stars" aria-hidden="true">
                        <Star />
                        <Star />
                        <Star />
                        <Star />
                        <Star />
                      </span>
                      <b>{RATING_SUMMARY.average.toFixed(1)}</b> from {RATING_SUMMARY.count.toLocaleString("en-IN")} verified reviews
                    </span>
                  )}
                  <span>
                    <TruckIcon /> Ships in 24 hours
                  </span>
                  <span>Free delivery over {formatRupees(shippingRules.freeDeliveryFromPaise)}</span>
                </p>
                <ul className="rs-hero-facts">
                  {HERO_FACTS.map((f) => (
                    <li key={f.label}>
                      <b>{f.value > 0 ? <CountUp to={f.value} suffix={f.unit} /> : `${f.value}${f.unit}`}</b>
                      <span>{f.label}</span>
                    </li>
                  ))}
                </ul>
                <div className="rs-hero-band">
                  <span>Grip it · Zip it · Dramatically</span>
                  <small>100g packs</small>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        {/* Layers: scroll → cursor tilt → entrance → float → hover lift, so transforms never fight */}
        <div className="rs-hero-stage">
          <motion.div className="rs-fan" style={reduce ? undefined : { y: fanY, scale: fanScale, rotate: fanRotate }}>
            <motion.div className="rs-fan-tilt" style={reduce ? undefined : { rotateX: rotX, rotateY: rotY, x: shiftX }}>
              {fan.map((pack, i) => (
                <button
                  key={pack.id}
                  type="button"
                  className={`rs-pouch ${FAN[i]} rs-tone-${pack.tone}${front === pack.slug ? " is-front" : ""}`}
                  onPointerEnter={() => focusPack(pack)}
                  onFocus={() => focusPack(pack)}
                  onClick={() => showProduct(pack)}
                  aria-label={`${pack.name}${pack.tag ? `, ${pack.tag}` : ""}: see it in the shop`}
                >
                  <motion.span
                    className="rs-pouch-enter"
                    initial={reduce ? false : { opacity: 0, scale: 0.82, y: 120, filter: "blur(12px)" }}
                    animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
                    transition={{ delay: 0.35 + i * 0.12, duration: 1.4, ease: EASE }}
                  >
                    <motion.span
                      className="rs-pouch-float"
                      animate={reduce ? undefined : { y: [0, -12, 0] }}
                      transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1.6 + i * 0.9 }}
                    >
                      <span className="rs-pouch-lift">
                        {pack.images[0] && <img className="rs-pack-shot" src={pack.images[0].url} alt="" fetchPriority={i === 0 ? "high" : undefined} />}
                      </span>
                    </motion.span>
                  </motion.span>
                </button>
              ))}
            </motion.div>
          </motion.div>

          {cheapest && (
            <div className="rs-sticker rs-sticker-price" aria-hidden="true">
              <span>
                <small>From</small>
                <b>{formatRupees(cheapest.pricePaise)}</b>
                <small>{packLabel(cheapest)}</small>
              </span>
            </div>
          )}
          <div className="rs-sticker rs-sticker-spin" aria-hidden="true">
            <svg viewBox="0 0 132 132">
              <defs>
                <path id="rs-ring" d="M66,66 m-50,0 a50,50 0 1,1 100,0 a50,50 0 1,1 -100,0" />
              </defs>
              <text>
                <textPath href="#rs-ring" textLength="312" lengthAdjust="spacing">
                  NO MAIDA • NO PALM OIL • SMALL BATCHES •
                </textPath>
              </text>
            </svg>
            <span className="rs-veg" />
          </div>
        </div>
      </div>

      <svg className="rs-hero-wave" viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 128 C 250 40, 520 18, 790 80 C 1050 140, 1260 112, 1440 36 L1440 170 L0 170 Z" />
      </svg>

      <motion.div className="rs-scroll-cue" aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }} style={reduce ? undefined : { opacity: cardOpacity }}>
        <span />
      </motion.div>
    </section>
  );
}
