"use client";

import { useActionState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { trackOrderAction, type TrackState } from "@/app/(shop)/track/actions";
import { Alert, StatusBadge, SubmitButton, TextField } from "@/components/ui";
import { TrackingTimeline } from "./TrackingTimeline";
import { EASE } from "@/components/landing/motion";

export function TrackForm({ initialOrder }: { initialOrder: string }) {
  const [state, action] = useActionState<TrackState, FormData>(trackOrderAction, {});
  const r = state.result;
  return (
    <>
      <section className="rs-sheet">
        <form action={action} className="rs-form" noValidate>
          {state.error && <Alert tone="error">{state.error}</Alert>}
          <div className="rs-form-row">
            <TextField label="Order number" name="orderNumber" placeholder="RS-2611-001001" defaultValue={state.values?.orderNumber ?? initialOrder} autoCapitalize="characters" required />
            <TextField label="Email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} required />
          </div>
          <div className="rs-form-actions">
            <SubmitButton pendingLabel="LOOKING…">TRACK ORDER</SubmitButton>
          </div>
        </form>
      </section>
      <AnimatePresence mode="wait">
        {r && (
          <motion.section key={r.orderNumber + r.status} className="rs-sheet" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: EASE }}>
            <div className="rs-toolbar">
              <h2 style={{ margin: 0 }}>{r.orderNumber}</h2>
              <StatusBadge status={r.status} />
            </div>
            {r.city && <p style={{ margin: "0 0 12px", color: "var(--ink-soft)" }}>Delivering to {r.city}</p>}
            <TrackingTimeline status={r.status} events={r.events} courier={r.courier} trackingNumber={r.trackingNumber} trackingUrl={r.trackingUrl} />
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
