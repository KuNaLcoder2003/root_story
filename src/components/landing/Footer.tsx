"use client";

import { useRef, type MouseEvent } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { CONTACT, INSTAGRAM } from "./content";
import { EASE, SplitReveal } from "./motion";
import { Logo } from "./icons";
import { useStore } from "@/components/store";
import type { Category } from "@/lib/types";

/* Navy footer; the giant wordmark rises letter by letter as you reach the end */

export function Footer() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { showProduct } = useStore();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const markY = useTransform(scrollYProgress, [0, 1], ["30%", "0%"]);

  const go = (slug: string, category: Category) => (e: MouseEvent) => {
    e.preventDefault();
    showProduct({ slug, category });
  };

  const columns: { title: string; links: { label: string; href: string; onClick?: (e: MouseEvent) => void; external?: boolean }[] }[] = [
    {
      title: "Shop",
      links: [
        { label: "Peanut butter", href: "/?tab=creamy#shop", onClick: go("classic-creamy", "creamy") },
        { label: "Edamame", href: "/?tab=edamame#shop", onClick: go("jaipuri-masala-edamame", "edamame") },
        { label: "Veggie chips", href: "/?tab=chips#shop", onClick: go("mandi-mix-chips", "chips") },
        { label: "Boxes & gifting", href: "/#box" },
        { label: "Batch drops", href: "/#drop" },
      ],
    },
    {
      title: "Learn",
      links: [
        { label: "What is edamame", href: "/#learn" },
        { label: "Back of the pack", href: "/#back" },
        { label: "Our story", href: "/#jaipur" },
        { label: "Made in Jaipur", href: "/#jaipur" },
      ],
    },
    {
      title: "Help",
      links: [
        { label: "Track your order", href: "/track" },
        { label: "Your account", href: "/account" },
        { label: "FAQ", href: "/#faq" },
        { label: "Delivery & damaged packs", href: "/#faq" },
        { label: `Instagram ${INSTAGRAM.handle}`, href: INSTAGRAM.url, external: true },
      ],
    },
  ];

  return (
    <footer className="rs-footer" ref={ref}>
      <div className="rs-footer-inner">
        <motion.div
          className="rs-footer-grid"
          initial={reduce ? false : { opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.9, ease: EASE }}
        >
          <div className="rs-footer-brand">
            <Logo light />
            <p className="rs-footer-tag">Rooted in Jaipur. Raised on crunch.</p>
            <address>
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
              <a href={CONTACT.whatsappLink} target="_blank" rel="noreferrer">
                {CONTACT.whatsapp} (WhatsApp)
              </a>
              <span>{CONTACT.address}</span>
              <span>{CONTACT.fssai}</span>
            </address>
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2>{col.title}</h2>
              <ul>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} onClick={l.onClick} {...(l.external ? { target: "_blank", rel: "noreferrer" } : {})}>
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </motion.div>

        <motion.p className="rs-wordmark" aria-hidden="true" style={reduce ? undefined : { y: markY }}>
          <SplitReveal text="The Root Story" trigger="inView" stagger={0.04} />
        </motion.p>

        <div className="rs-footer-base">
          <p>*Protein and nutrition figures are targets until lab-verified.</p>
          <p>© {new Date().getFullYear()} The Root Story · Made in Jaipur</p>
        </div>
      </div>
    </footer>
  );
}
