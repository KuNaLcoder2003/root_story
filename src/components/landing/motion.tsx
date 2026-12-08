"use client";

import { useEffect, useRef, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";

/* ------------------------------------------------------------------ */
/* Shared motion language for every section                            */
/* ------------------------------------------------------------------ */

/** Fast start, long soft landing */
export const EASE = [0.16, 1, 0.3, 1] as const;

/* ---------- Letter-by-letter reveal (hero, footer wordmark) ---------- */

const charVariants: Variants = {
  hidden: { y: "115%", rotate: 8 },
  show: (d: number) => ({ y: "0%", rotate: 0, transition: { delay: d, duration: 0.9, ease: EASE } }),
};

export function SplitReveal({
  text,
  delay = 0,
  stagger = 0.028,
  trigger = "mount",
}: {
  text: string;
  delay?: number;
  stagger?: number;
  /** "mount" plays on page load, "inView" when scrolled into view */
  trigger?: "mount" | "inView";
}) {
  const reduce = useReducedMotion();
  const play = trigger === "mount" ? { animate: "show" } : { whileInView: "show", viewport: { once: true, amount: 0.4 } };
  let i = 0;
  return (
    <motion.span initial={reduce ? false : "hidden"} {...play}>
      <span className="rs-sr">{text}</span>
      {text.split(" ").map((word, w) => (
        <span className="rs-word" key={w} aria-hidden="true">
          {[...word].map((ch) => {
            const n = i++;
            return (
              <span className="rs-char-mask" key={n}>
                <motion.span className="rs-char" variants={charVariants} custom={delay + n * stagger}>
                  {ch}
                </motion.span>
              </span>
            );
          })}
        </span>
      ))}
    </motion.span>
  );
}

/* ---------- Section heading: words rise out of a mask ---------- */

const wordVariants: Variants = {
  hidden: { y: "115%", rotate: 6 },
  show: (i: number) => ({ y: "0%", rotate: 0, transition: { delay: i * 0.08, duration: 0.9, ease: EASE } }),
};

/** Two-line display heading. The second line takes the accent colour. */
export function SectionHeading({
  lines,
  as: Tag = "h2",
  className = "rs-h2",
  id,
}: {
  lines: [string, string?];
  as?: "h2" | "h3";
  className?: string;
  id?: string;
}) {
  const reduce = useReducedMotion();
  const MotionTag = Tag === "h2" ? motion.h2 : motion.h3;
  let i = 0;
  return (
    <MotionTag
      id={id}
      className={className}
      initial={reduce ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, amount: 0.5 }}
    >
      {lines.map((line, l) =>
        line ? (
          <span key={l} className={`rs-h-line${l === 1 ? " rs-accent" : ""}`}>
            {line.split(" ").map((word) => {
              const n = i++;
              return (
                <span className="rs-mask" key={n}>
                  <motion.span variants={wordVariants} custom={n}>
                    {word}
                  </motion.span>
                </span>
              );
            })}
          </span>
        ) : null,
      )}
    </MotionTag>
  );
}

/* ---------- Generic reveal ---------- */

export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "p" | "li";
}) {
  const reduce = useReducedMotion();
  const M = as === "p" ? motion.p : as === "li" ? motion.li : motion.div;
  return (
    <M
      className={className}
      initial={reduce ? false : { opacity: 0, y, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ delay, duration: 0.9, ease: EASE }}
    >
      {children}
    </M>
  );
}

/* ---------- Magnetic button / link ---------- */

export function Magnetic({
  children,
  className,
  href,
  onClick,
  ariaLabel,
}: {
  children: ReactNode;
  className: string;
  href?: string;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  ariaLabel?: string;
}) {
  const reduce = useReducedMotion();
  const x = useSpring(0, { stiffness: 300, damping: 18, mass: 0.4 });
  const y = useSpring(0, { stiffness: 300, damping: 18, mass: 0.4 });
  const ix = useTransform(x, (v) => v * 0.35);
  const iy = useTransform(y, (v) => v * 0.35);

  const move = (e: PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.3);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.4);
  };
  const leave = () => {
    x.set(0);
    y.set(0);
  };

  const inner = (
    <motion.span className="rs-magnetic-inner" style={{ x: ix, y: iy }}>
      {children}
    </motion.span>
  );

  const shared = {
    className,
    style: { x, y },
    onPointerMove: move,
    onPointerLeave: leave,
    whileTap: { scale: 0.95 },
    onClick,
    "aria-label": ariaLabel,
  };

  return href ? (
    <motion.a href={href} {...shared}>
      {inner}
    </motion.a>
  ) : (
    <motion.button type="button" {...shared}>
      {inner}
    </motion.button>
  );
}

/* ---------- Number that counts up when it scrolls into view ---------- */

export function CountUp({ to, prefix = "", suffix = "", duration = 1.6 }: { to: number; prefix?: string; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  // Starts at 0 on the server and the client alike, so hydration matches; reduced motion jumps straight to the end
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => `${prefix}${Math.round(v)}${suffix}`);

  useEffect(() => {
    if (reduce) return void mv.set(to);
    if (!inView) return;
    const controls = animate(mv, to, { duration, ease: EASE });
    return () => controls.stop();
  }, [inView, reduce, to, duration, mv]);

  return (
    <span ref={ref}>
      <span className="rs-sr">{`${prefix}${to}${suffix}`}</span>
      <motion.span aria-hidden="true">{text}</motion.span>
    </span>
  );
}
