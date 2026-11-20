"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect } from "react";
import { useStore } from "@/components/store";

/** Shown once after a successful payment */
export function Celebrate({ orderNumber }: { orderNumber: string }) {
  const reduce = useReducedMotion();
  const { clear, lines } = useStore();
  // The jhola is cleared after payment; also clear here in case the tab was closed mid-way
  useEffect(() => {
    if (lines.length) clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <motion.div
      className="rs-celebrate"
      role="status"
      initial={reduce ? false : { opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 220, damping: 20 }}
    >
      <motion.span className="rs-celebrate-check" initial={reduce ? false : { scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 400, damping: 14, delay: 0.15 }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35, duration: 0.5 }} />
        </svg>
      </motion.span>
      <div>
        <h2>Order confirmed</h2>
        <p>Thank you! {orderNumber} is paid and will leave our Jaipur kitchen within 24 hours.</p>
      </div>
    </motion.div>
  );
}
