"use client";

import { useRef } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import { PROMISES_BACK, PROMISES_FRONT } from "./content";
import { Bean, Leaf, Puff } from "./icons";

const ICONS = [Bean, Leaf, Puff];

/* Two crossing bands that run on their own, speed up and lean with scroll
   speed, and reverse when you scroll back up. */

const wrap = (min: number, max: number, v: number) => {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
};

function Row({ baseVelocity, className, items }: { baseVelocity: number; className: string; items: string[] }) {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 400 });
  const factor = useTransform(smooth, [0, 1000], [0, 4], { clamp: false });
  const skew = useTransform(smooth, [-2500, 2500], [-7, 7]);
  const direction = useRef(1);

  // Four identical copies; wrapping by one copy (25%) makes the loop seamless
  const x = useTransform(baseX, (v) => `${wrap(-50, -25, v)}%`);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    let moveBy = direction.current * baseVelocity * (delta / 1000);
    const f = factor.get();
    if (f < 0) direction.current = -1;
    else if (f > 0) direction.current = 1;
    moveBy += direction.current * moveBy * f;
    baseX.set(baseX.get() + moveBy);
  });

  return (
    <div className={`rs-band ${className}`}>
      <motion.div className="rs-band-track" style={reduce ? undefined : { x, skewX: skew }}>
        {[0, 1, 2, 3].map((copy) => (
          <span className="rs-band-copy" key={copy}>
            {items.map((p, i) => {
              const Icon = ICONS[i % ICONS.length];
              return (
                <span className="rs-band-item" key={p}>
                  {p}
                  <Icon />
                </span>
              );
            })}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

export function PromiseBand() {
  return (
    <section className="rs-bands" aria-label="What goes into every pack">
      <ul className="rs-sr">
        {[...PROMISES_FRONT.slice(0, 3), ...PROMISES_BACK].map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <div aria-hidden="true">
        <Row baseVelocity={-2.2} className="rs-band-back" items={PROMISES_BACK} />
        <Row baseVelocity={2.6} className="rs-band-front" items={PROMISES_FRONT} />
      </div>
    </section>
  );
}
