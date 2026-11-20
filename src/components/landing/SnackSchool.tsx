"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import { ARTICLES } from "./content";
import { EASE, Reveal, SectionHeading } from "./motion";
import { Arrow } from "./icons";

/* Read before you crunch — article cards stagger in, image zooms on hover */

const grid: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.12 } } };
const card: Variants = {
  hidden: { opacity: 0, y: 60 },
  show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } },
};

export function SnackSchool() {
  const reduce = useReducedMotion();
  return (
    <section className="rs-section" id="learn" aria-labelledby="learn-title">
      <div className="rs-head">
        <SectionHeading id="learn-title" lines={["Read before", "you crunch"]} />
        <Reveal delay={0.25}>
          {/* TODO: link to the blog index */}
          <a className="rs-link" href="#learn">
            ALL ARTICLES <Arrow />
          </a>
        </Reveal>
      </div>

      <motion.div className="rs-articles" variants={grid} initial={reduce ? false : "hidden"} whileInView="show" viewport={{ once: true, amount: 0.2 }}>
        {ARTICLES.map((a) => (
          <motion.a key={a.title} href={a.href} className={`rs-article rs-tone-${a.tone}`} variants={card}>
            <div className="rs-article-img">
              <img src={a.img} alt="" loading="lazy" />
            </div>
            <span className="rs-tag">{a.kicker}</span>
            <h3>{a.title}</h3>
            <p>{a.body}</p>
            <span className="rs-read">
              READ <Arrow />
            </span>
          </motion.a>
        ))}
      </motion.div>
    </section>
  );
}
