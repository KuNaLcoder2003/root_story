"use client";

import { motion } from "framer-motion";
import { EASE } from "./motion";

/** The pack wordmark: THE / ROOT / STORY, with the linked O's and the root under the last O.
    `inline` sets it on one line (the vertical logotype in the hero, the footer). */
export function Lockup({ inline = false }: { inline?: boolean }) {
  return (
    <span className={`rs-lockup${inline ? " rs-lockup-inline" : ""}`} aria-hidden="true">
      <span className="rs-lockup-the">THE</span>
      <span className="rs-lockup-word">
        R
        <svg className="rs-lockup-oo" viewBox="0 0 28.5 19.5">
          <circle cx="8.6" cy="8.6" r="7.6" />
          <circle cx="19.4" cy="10.6" r="7.6" />
        </svg>
        T
      </span>
      <span className="rs-lockup-word">
        ST
        <svg className="rs-lockup-o" viewBox="0 0 17 30">
          <circle cx="8.5" cy="8.6" r="7.6" />
          <path d="M8.5 16.2V23M4 19.6h9M8.5 23l-3.6 5.2M8.5 23l3.6 5.2" />
        </svg>
        RY
      </span>
    </span>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <a className={`rs-logo${light ? " rs-logo-light" : ""}`} href="/" aria-label="The Root Story home">
      <Lockup />
    </a>
  );
}

/* Separators for the running bands: a bean, a leaf and a puff, one per snack */
export const Bean = () => (
  <svg className="rs-band-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7.5 3.5c2.6-.9 4.6.9 4.9 3.1.2 1.4 1.2 2.2 2.6 2.5 2.4.6 4.2 2.6 3.4 5.3-.9 3.2-4.9 5.6-9.4 5.6C5 20 2.8 16.4 3.3 12.4c.3-2.5 1.6-3.4 1.6-5.1 0-1.7.6-3.2 2.6-3.8Z" />
  </svg>
);

export const Leaf = () => (
  <svg className="rs-band-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M20.5 3.5C11 3.6 4.6 8.2 4.2 15.3c-.1 1.5.2 2.8.8 3.9L3 21.2l1.1 1.1 2-2c1.1.6 2.4.9 3.9.8 7.1-.4 11.7-6.8 10.5-17.6Z" />
  </svg>
);

export const Puff = () => (
  <svg className="rs-band-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3.2l1.6 1.4 2.1-.4.8 2 2 .8-.4 2.1L19.5 11l-1.4 1.6.4 2.1-2 .8-.8 2-2.1-.4L12 18.5l-1.6-1.4-2.1.4-.8-2-2-.8.4-2.1L4.5 11l1.4-1.6-.4-2.1 2-.8.8-2 2.1.4Z" />
  </svg>
);

export const Star = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
  </svg>
);

export const Arrow = () => (
  <svg className="rs-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export const Check = ({ draw = true }: { draw?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={draw ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 0.45, ease: EASE }} />
  </svg>
);

export const FlipIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
    <path d="M3 21v-5h5" />
  </svg>
);

export const BagIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 8h14l-1.2 11.2A2 2 0 0 1 15.8 21H8.2a2 2 0 0 1-2-1.8L5 8Z" />
    <path d="M9 10V7a3 3 0 0 1 6 0v3" />
  </svg>
);

export const CloseIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const UserIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
);

export const TruckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
    <circle cx="7" cy="17.5" r="1.8" />
    <circle cx="17" cy="17.5" r="1.8" />
  </svg>
);

export const ShieldIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3Z" />
    <path d="M8.5 12l2.5 2.5 4.5-5" />
  </svg>
);

/** FSSAI vegetarian mark, as printed on the packs */
export const VegMark = ({ label = "Vegetarian" }: { label?: string }) => <span className="rs-veg" role="img" aria-label={label} />;
