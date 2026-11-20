"use client";

import { useRef, type PointerEvent } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
const heroImage = "/images/hero_root.webp";
import { EASE, Magnetic, SplitReveal } from "./motion";
import { Arrow } from "./icons";

/* Letter reveal, cursor tilt, idle float, scroll parallax */

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;

  // 0 when the hero top hits the viewport top, 1 when the hero has scrolled out
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });

  // Headline drifts up, its lines spread apart, blurs and fades
  const line1X = useTransform(p, [0, 1], ["0%", "-14%"]);
  const line2X = useTransform(p, [0, 1], ["0%", "14%"]);
  const headlineY = useTransform(p, [0, 1], [0, -160]);
  const headlineOpacity = useTransform(p, [0, 0.5], [1, 0]);
  const headlineBlur = useTransform(p, [0, 0.5], [0, 10]);
  const headlineFilter = useMotionTemplate`blur(${headlineBlur}px)`;

  // The tub rises, pushes toward the viewer and tilts a touch
  const imgY = useTransform(p, [0, 1], [0, -240]);
  const imgScale = useTransform(p, [0, 1], [1, 1.25]);
  const imgRotate = useTransform(p, [0, 1], [0, -4]);

  // Colour glows drift at different speeds for depth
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

  return (
    <section className="rs-hero" id="top" ref={ref} onPointerMove={onMove} onPointerLeave={onLeave}>
      <motion.div className="rs-glow rs-glow-a" style={reduce ? undefined : { y: glowA }} aria-hidden="true" />
      <motion.div className="rs-glow rs-glow-b" style={reduce ? undefined : { y: glowB }} aria-hidden="true" />

      <motion.h1 style={reduce ? undefined : { y: headlineY, opacity: headlineOpacity, filter: headlineFilter }}>
        <motion.span className="rs-line" style={reduce ? undefined : { x: line1X }}>
          <SplitReveal text="Rooted in Jaipur." delay={0.15} />
        </motion.span>
        <motion.span className="rs-line rs-accent" style={reduce ? undefined : { x: line2X }}>
          <SplitReveal text="Raised on crunch." delay={0.5} />
        </motion.span>
      </motion.h1>

      <motion.div
        className="rs-hero-copy"
        style={reduce ? undefined : { opacity: headlineOpacity }}
        initial={reduce ? false : { opacity: 0, y: 16, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ delay: 0.95, duration: 0.9, ease: EASE }}
      >
        <p className="rs-hero-sub">
          Stone-ground peanut butter, roasted edamame and real-vegetable chips with desi masala. No palm oil, no maida, nothing you
          need Google to pronounce.
        </p>
        <div className="rs-hero-ctas">
          <Magnetic className="rs-btn" href="#shop">
            SHOP THE GANG
          </Magnetic>
          <Magnetic className="rs-btn rs-btn-ghost" href="#box">
            TRY 4 PACKS FOR ₹199 <Arrow />
          </Magnetic>
        </div>
      </motion.div>

      {/* Layers: scroll → float → cursor tilt → entrance, so transforms never fight */}
      <motion.div className="rs-hero-media" style={reduce ? undefined : { y: imgY, scale: imgScale, rotate: imgRotate }}>
        <motion.div
          className="rs-float"
          animate={reduce ? undefined : { y: [0, -12, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1.6 }}
        >
          <motion.div className="rs-tilt" style={reduce ? undefined : { rotateX: rotX, rotateY: rotY, x: shiftX }}>
            <motion.img
              src={heroImage}
              alt="White Choco Crispy peanut butter tub bursting out of a swirl of peanut butter, peanuts and white chocolate"
              width={1686}
              height={933}
              fetchPriority="high"
              initial={reduce ? false : { opacity: 0, scale: 0.82, y: 120, filter: "blur(12px)" }}
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
              transition={{ delay: 0.35, duration: 1.4, ease: EASE }}
            />
          </motion.div>
        </motion.div>
      </motion.div>

      <motion.div
        className="rs-scroll-cue"
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8 }}
        style={reduce ? undefined : { opacity: headlineOpacity }}
      >
        <span />
      </motion.div>
    </section>
  );
}
