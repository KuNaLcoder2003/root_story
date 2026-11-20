"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, useTransform, type Variants } from "framer-motion";
import { TAB_GROUPS } from "./content";
import type { Category, Product } from "@/lib/types";
import { EASE, Reveal, SectionHeading } from "./motion";
import { useStore } from "@/components/store";
import { ProductCard } from "./ProductCard";

const TABS = TAB_GROUPS.flatMap((g) => g.tabs);

const gridVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.11, delayChildren: 0.05 } },
  exit: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
};

/* Scroll-linked panel that slides over the hero, grouped tabs, flip cards */

export function Shop({ products, initialTab, focusSlug }: { products: Product[]; initialTab?: Category; focusSlug?: string }) {
  const { tab: active, setTab, showProduct } = useStore();
  const visible = products.filter((p) => p.category === active);

  // Arriving from another page with ?tab=…&p=… (footer links, product pages)
  useEffect(() => {
    if (!initialTab) return;
    const target = products.find((p) => p.slug === focusSlug);
    if (target) showProduct(target);
    else setTab(initialTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab, focusSlug]);
  const reduce = useReducedMotion();
  // Revealed once on first scroll; after that every tab's grid animates in directly
  const [revealed, setRevealed] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Panel grows to full width and its corners settle as it slides over the hero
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
          <SectionHeading id="shop-title" lines={["Meet the", "gang"]} />
          <Reveal as="p" delay={0.25}>
            Peanut butter stone-ground in small batches, and Jaipur snacks at ₹49 a pack. Tap Flip on any pack to read its back.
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
          {TAB_GROUPS.map((group) => (
            <div className="rs-tab-group" key={group.label} role="presentation">
              <span className="rs-tab-group-label" aria-hidden="true">
                {group.label}
              </span>
              <div className="rs-tab-row" role="presentation">
                {group.tabs.map((tab) => {
                  const i = TABS.findIndex((t) => t.id === tab.id);
                  return (
                    <button
                      key={tab.id}
                      ref={(el) => {
                        tabRefs.current[i] = el;
                      }}
                      role="tab"
                      aria-selected={active === tab.id}
                      aria-controls="shop-panel"
                      aria-label={`${group.label.split(" ·")[0]}: ${tab.label}`}
                      tabIndex={active === tab.id ? 0 : -1}
                      className="rs-tab"
                      onClick={() => setTab(tab.id)}
                      onKeyDown={(e) => onTabKey(e, i)}
                    >
                      {active === tab.id && (
                        <motion.span layoutId="rs-tab-pill" className="rs-tab-pill" transition={{ type: "spring", stiffness: 420, damping: 32 }} />
                      )}
                      <span className="rs-tab-label">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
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
            {visible.length === 0 && <p className="rs-empty-grid">New batch coming soon. Check back shortly.</p>}
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {active === "edamame" && (
            <motion.p
              className="rs-footnote"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { delay: 0.4 } }}
              exit={{ opacity: 0 }}
            >
              *Protein and nutrition figures are targets until lab-verified.
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
