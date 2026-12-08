"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { ANNOUNCEMENTS } from "./content";
import { EASE, Magnetic } from "./motion";
import { BagIcon, CloseIcon, Logo, UserIcon } from "./icons";
import type { SessionUser } from "@/lib/types";
import { useScrollLock, useStore } from "@/components/store";
import { formatRupees } from "@/lib/money";

const LINKS = [
  { label: "Shop", href: "/#shop" },
  { label: "Build a box", href: "/#box" },
  { label: "Nutrition", href: "/#back" },
  { label: "Our story", href: "/#story" },
];

/* ---------- Announcement bar: all three on desktop, rotating on phones ---------- */

function AnnouncementBar() {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  const { shippingRules } = useStore();
  const offers = [`Free delivery above ${formatRupees(shippingRules.freeDeliveryFromPaise)}`, ...ANNOUNCEMENTS];

  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % (ANNOUNCEMENTS.length + 1)), 3200);
    return () => window.clearInterval(t);
  }, [reduce]);

  return (
    <div className="rs-announce" role="region" aria-label="Offers">
      <ul className="rs-announce-all">
        {offers.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
      <div className="rs-announce-one" aria-hidden="true">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={i}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            {offers[i]}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- Jhola (cart) button with a count that pops when it changes ---------- */

function JholaButton() {
  const { count, openCart } = useStore();
  return (
    <Magnetic className="rs-btn rs-jhola" onClick={openCart} ariaLabel={`Open your jhola, ${count} ${count === 1 ? "item" : "items"}`}>
      <BagIcon />
      <span className="rs-jhola-label">Jhola</span>
      <span className="rs-jhola-count-wrap">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={count}
            className="rs-jhola-count"
            initial={{ y: "-100%", scale: 0.6 }}
            animate={{ y: "0%", scale: 1 }}
            exit={{ y: "100%", scale: 0.6 }}
            transition={{ type: "spring", stiffness: 500, damping: 26 }}
          >
            {count}
          </motion.span>
        </AnimatePresence>
      </span>
    </Magnetic>
  );
}

/* ---------- Full-screen menu for phones ---------- */

function MobileMenu({ open, onClose, user }: { open: boolean; onClose: () => void; user: SessionUser | null }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="rs-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
          animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
          exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <div className="rs-menu-top">
            <Logo light />
            <button ref={closeRef} type="button" className="rs-icon-btn rs-icon-btn-light" onClick={onClose} aria-label="Close menu">
              <CloseIcon />
            </button>
          </div>
          <nav aria-label="Mobile">
            <ul>
              {[...LINKS, { label: "FAQ", href: "/#faq" }].map((l, i) => (
                <li key={l.href} className="rs-mask">
                  <motion.a
                    href={l.href}
                    onClick={onClose}
                    initial={{ y: "110%" }}
                    animate={{ y: "0%" }}
                    transition={{ delay: 0.2 + i * 0.07, duration: 0.8, ease: EASE }}
                  >
                    {l.label}
                  </motion.a>
                </li>
              ))}
            </ul>
          </nav>
          <motion.div className="rs-menu-foot" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }}>
            <div className="rs-menu-account">
              {user ? (
                <>
                  <Link href="/account" onClick={onClose}>My account</Link>
                  <Link href="/account/orders" onClick={onClose}>Orders</Link>
                  {user.isAdmin && <Link href="/admin" onClick={onClose}>Admin</Link>}
                </>
              ) : (
                <>
                  <Link href="/login" onClick={onClose}>Log in</Link>
                  <Link href="/signup" onClick={onClose}>Create account</Link>
                </>
              )}
              <Link href="/track" onClick={onClose}>Track order</Link>
            </div>
            <p>Rooted in Jaipur. Raised on crunch.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Header ---------- */

export function Header({ user }: { user: SessionUser | null }) {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const burgerRef = useRef<HTMLButtonElement>(null);

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 60));

  const closeMenu = () => {
    setMenuOpen(false);
    burgerRef.current?.focus();
  };

  return (
    <>
      <AnnouncementBar />
      <motion.header
        className={`rs-nav${scrolled ? " is-scrolled" : ""}`}
        initial={{ y: -90 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.9, ease: EASE }}
      >
        <div className="rs-nav-inner">
          <nav className="rs-nav-links" aria-label="Primary">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
          </nav>
          <Logo />
          <div className="rs-nav-end">
            {user?.isAdmin && (
              <Link href="/admin" className="rs-nav-admin">
                Admin
              </Link>
            )}
            <Link
              href={user ? "/account" : "/login"}
              className="rs-icon-btn rs-account-btn"
              aria-label={user ? `Your account (${user.fullName || user.email})` : "Log in"}
              title={user ? "Your account" : "Log in"}
            >
              {user ? <span className="rs-avatar">{(user.fullName || user.email).charAt(0).toUpperCase()}</span> : <UserIcon />}
            </Link>
            <JholaButton />
            <button
              ref={burgerRef}
              type="button"
              className="rs-icon-btn rs-burger"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </motion.header>
      <MobileMenu open={menuOpen} onClose={closeMenu} user={user} />
    </>
  );
}
