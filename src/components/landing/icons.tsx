"use client";

import { motion } from "framer-motion";
import { EASE } from "./motion";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <a className={`rs-logo${light ? " rs-logo-light" : ""}`} href="/" aria-label="The Root Story home">
      <LogoMark />
      <span>
        <small>THE</small>ROOT STORY
      </span>
    </a>
  );
}

export function LogoMark({ size }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <circle cx="24" cy="24" r="23" fill="#B8406A" />
      <path d="M24 9c6 0 10 4.5 10 10 0 3.5-2.4 5.5-2.4 9s2.4 5 2.4 8.5c0 5-4.2 8-10 8s-10-3-10-8c0-3.5 2.4-5 2.4-8.5S14 22.5 14 19c0-5.5 4-10 10-10Z" fill="#FBF7F6" />
      <path d="M24 44v-8M24 36c-3-1-5-3-6-6M24 36c3-1 5-3 6-6" stroke="#1D2147" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Small peanut used as a separator in the running bands */
export const Peanut = () => (
  <svg className="rs-peanut-dot" viewBox="0 0 20 32" aria-hidden="true">
    <path d="M10 1c5 0 8 3.4 8 7.6 0 2.8-2 4.3-2 7.4s2 4.6 2 7.4C18 27.6 15 31 10 31s-8-3.4-8-7.6c0-2.8 2-4.3 2-7.4S2 11.4 2 8.6C2 4.4 5 1 10 1Z" />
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
