"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, useTransform, type Variants } from "framer-motion";
import type { Product } from "@/lib/types";
import { EASE, Reveal, SectionHeading } from "./motion";
import { useStore, type ShopTab } from "@/components/store";
import { cardVariants, ProductCard } from "./ProductCard";
import { Arrow } from "./icons";

const TABS: { id: ShopTab; label: string }[] = [
  { id: "snacks", label: "Single packs" },
  { id: "combos", label: "Combos" },
];

const gridVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.11, delayChildren: 0.05 } },
  exit: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
};

/* Scroll-linked panel that slides over the hero, single packs vs combos, flip cards */

export function Shop({ products, initialTab, focusSlug }: { products: Product[]; initialTab?: ShopTab; focusSlug?: string }) {
  const { tab: active, setTab, showProduct } = useStore();
  const singles = products.filter((p) => p.category !== "box");
  const combos = products.filter((p) => p.category === "box");
  const visible = active === "combos" ? combos : singles;

  // Arriving from another page with ?tab=…&p=… (footer links, product pages)
  useEffect(() => {
    const target = products.find((p) => p.slug === focusSlug);
    if (target) showProduct(target);
    else if (initialTab) setTab(initialTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab, focusSlug]);

  const reduce = useReducedMotion();
  // Revealed once on first scroll; after that every tab's grid animates in directly
  const [revealed, setRevealed] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Panel grows to full width and its corners settle as it slides up
  const panelRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: panelRef, offset: ["start end", "start 0.25"] });
  const pp = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  const panelScale = useTransform(pp, [0, 1], [0.9, 1]);
  const panelRadius = useTransform(pp, [0, 1], [72, 36]);
  const panelY = useTransform(pp, [0, 1], [60, 0]);

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <section className="rs-shop" id="shop" aria-labelledby="shop-title">
      <motion.div
        ref={panelRef}
        className="rs-panel"
        onViewportEnter={() => setRevealed(true)}
        viewport={{ once: true, amount: 0.05 }}
        style={reduce ? undefined : { scale: panelScale, y: panelY, borderTopLeftRadius: panelRadius, borderTopRightRadius: panelRadius }}
      >
        <div className="rs-head">
          <div>
            <p className="rs-kicker">The line-up</p>
            <SectionHeading id="shop-title" lines={["Meet the", "gang."]} />
          </div>
          <Reveal as="p" delay={0.25}>
            Three snacks, one rule: no maida, no palm oil. Tap <b>Flip</b> on any pack to read its back.
          </Reveal>
        </div>

        <motion.div
          className="rs-tabs"
          role="tablist"
          aria-label="Filter products"
          initial={reduce ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.8 }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.15 }}
        >
          {TABS.map((tab, i) => (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              role="tab"
              aria-selected={active === tab.id}
              aria-controls="shop-panel"
              tabIndex={active === tab.id ? 0 : -1}
              className="rs-tab"
              onClick={() => setTab(tab.id)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              {active === tab.id && <motion.span layoutId="rs-tab-pill" className="rs-tab-pill" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
              <span className="rs-tab-label">
                {tab.label}
                {tab.id === "combos" && combos.length > 0 && <span className="rs-tab-note">Ships free</span>}
              </span>
            </button>
          ))}
        </motion.div>

        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            id="shop-panel"
            className="rs-grid"
            role="tabpanel"
            variants={gridVariants}
            initial={reduce ? false : "hidden"}
            animate={revealed || reduce ? "show" : "hidden"}
            exit="exit"
          >
            {visible.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
            {active === "combos" && (
              <motion.a href="#box" className="rs-card rs-build-card" variants={cardVariants}>
                <span className="rs-kicker">Your mix</span>
                <span className="rs-build-card-title">Build your own box</span>
                <span className="rs-build-card-copy">Pick any mix of flavours and add them in one go.</span>
                <span className="rs-link">
                  START BUILDING <Arrow />
                </span>
              </motion.a>
            )}
            {visible.length === 0 && active === "snacks" && <p className="rs-empty-grid">New batch coming soon. Check back shortly.</p>}
          </motion.div>
        </AnimatePresence>

        <div className="rs-grid-foot">
          <span className="rs-swipe-hint" aria-hidden="true">
            Swipe for more →
          </span>
          <a className="rs-link" href="#back">
            COMPARE ALL THREE LABELS <Arrow />
          </a>
          <p className="rs-fine">*Per 100g, from each pack&apos;s nutrition panel.</p>
        </div>
      </motion.div>
    </section>
  );
}
