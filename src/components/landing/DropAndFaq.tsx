"use client";

import { useId, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { FAQS } from "./content";
import { EASE, Reveal, SectionHeading } from "./motion";
import { Check } from "./icons";

/* ---------- Batch drops sign-up ---------- */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/;

function DropSignup() {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const shake = useAnimationControls();
  const reduce = useReducedMotion();
  const inputId = useId();
  const errorId = useId();

  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const v = value.trim();
    const fail = (msg: string) => {
      setError(msg);
      if (!reduce) shake.start({ x: [0, -10, 9, -6, 4, 0], transition: { duration: 0.45 } });
    };
    if (!EMAIL.test(v) && !PHONE.test(v)) return fail("Enter a 10-digit mobile number or an email address.");
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact: v }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) return fail(data.error ?? "Couldn't sign you up right now. Please try again.");
      setDone(true);
    } catch {
      fail("You seem to be offline. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      className="rs-drop"
      id="drop"
      initial={reduce ? false : { opacity: 0, y: 50, rotate: -1.5 }}
      whileInView={{ opacity: 1, y: 0, rotate: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.9, ease: EASE }}
    >
      <div className="rs-drop-ticket rs-ticket">
      <SectionHeading as="h3" className="rs-h3" lines={["Get the next", "flavour first."]} />
      <p className="rs-lead">New flavours drop in small batches. Subscribers get one hour of early access.</p>

      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div
            key="done"
            className="rs-drop-done"
            role="status"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 22 }}
          >
            <span className="rs-drop-check">
              <Check />
            </span>
            <p>
              You're on the list. We'll message <strong>{value.trim()}</strong> an hour before the next batch drops.
            </p>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={submit} noValidate exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
            <label htmlFor={inputId}>Phone or email</label>
            <motion.div className="rs-drop-field" animate={shake}>
              <input
                id={inputId}
                type="text"
                inputMode="email"
                autoComplete="email"
                placeholder="98xxxxxx01 or you@email.com"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (error) setError("");
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
              />
              <button type="submit" className="rs-btn rs-btn-ink" disabled={busy}>
                {busy ? "JOINING…" : "JOIN THE DROP"}
              </button>
            </motion.div>
            <AnimatePresence>
              {error ? (
                <motion.p key="err" id={errorId} className="rs-error" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  {error}
                </motion.p>
              ) : (
                <motion.p key="hint" className="rs-fine" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  No spam, only crunch.
                </motion.p>
              )}
            </AnimatePresence>
          </motion.form>
        )}
      </AnimatePresence>
      </div>
    </motion.div>
  );
}

/* ---------- FAQ accordion ---------- */

function FaqItem({ q, a, open, onToggle, index }: { q: string; a: string; open: boolean; onToggle: () => void; index: number }) {
  const id = useId();
  const reduce = useReducedMotion();
  return (
    <Reveal as="li" className={`rs-faq-item${open ? " is-open" : ""}`} delay={index * 0.06} y={16}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle}>
          <span>{q}</span>
          <span className="rs-faq-icon" aria-hidden="true">
            <span />
            <span />
          </span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            role="region"
            className="rs-faq-answer"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <p>{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </Reveal>
  );
}

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="rs-faq" id="faq">
      <p className="rs-kicker">Before your first bite</p>
      <SectionHeading as="h2" lines={["Quick", "answers."]} />
      <ul>
        {FAQS.map((f, i) => (
          <FaqItem key={f.q} q={f.q} a={f.a} index={i} open={open === i} onToggle={() => setOpen(open === i ? null : i)} />
        ))}
      </ul>
    </div>
  );
}

export function DropAndFaq() {
  return (
    <section className="rs-section rs-drop-faq" aria-label="Batch drops and questions">
      <DropSignup />
      <Faq />
    </section>
  );
}
