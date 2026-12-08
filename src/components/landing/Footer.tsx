"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { CONTACT, INSTAGRAM } from "./content";
import { EASE, SplitReveal } from "./motion";
import { Logo } from "./icons";

/* Deep-green footer; the giant wordmark rises letter by letter as you reach the end */

export function Footer({ shopLinks }: { shopLinks: { label: string; href: string }[] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const markY = useTransform(scrollYProgress, [0, 1], ["30%", "0%"]);

  const columns: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
    {
      title: "Shop",
      links: [...shopLinks, { label: "Build a box", href: "/#box" }, { label: "Batch drops", href: "/#drop" }],
    },
    {
      title: "Learn",
      links: [
        { label: "Back of the pack", href: "/#back" },
        { label: "Craving finder", href: "/#finder" },
        { label: "Our story", href: "/#story" },
        { label: "FAQ", href: "/#faq" },
      ],
    },
    {
      title: "Help",
      links: [
        { label: "Track your order", href: "/track" },
        { label: "Your account", href: "/account" },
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
            <ul className="rs-pay" aria-label="Ways to pay">
              <li>UPI</li>
              <li>Cards</li>
              <li>Netbanking</li>
              <li>Wallets</li>
            </ul>
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2>{col.title}</h2>
              <ul>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} {...(l.external ? { target: "_blank", rel: "noreferrer" } : {})}>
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
          <p>*Edamame Beans and Jowar Puffs, per 100g. Nutrition figures are from each pack&apos;s table.</p>
          <p>© {new Date().getFullYear()} The Root Story · Rooted in Jaipur</p>
        </div>
      </div>
    </footer>
  );
}
