"use client";

import { useId } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { packFor } from "./content";
import { EASE, Reveal, SectionHeading } from "./motion";
import { Check } from "./icons";
import { useWaitlist } from "@/components/product/useWaitlist";
import type { Product } from "@/lib/types";

/* What's next: every product marked "Coming soon" in /admin, each with a
   one-field waitlist sign-up. The section hides itself when nothing is coming. */

export function ComingSoon({ products, userEmail }: { products: Product[]; userEmail: string | null }) {
  if (products.length === 0) return null;
  return (
    <section className="rs-section rs-soon" id="coming-soon" aria-labelledby="soon-title">
      <div className="rs-head">
        <div>
          <p className="rs-kicker">On the stove</p>
          <SectionHeading id="soon-title" lines={["Coming", "soon."]} />
        </div>
        <Reveal as="p" delay={0.2}>
          New flavours and boxes we&apos;re still perfecting. Leave your email and we&apos;ll tell you the day they land.
        </Reveal>
      </div>
      <ul className="rs-soon-grid">
        {products.map((p, i) => (
          <SoonCard key={p.id} product={p} index={i} userEmail={userEmail} />
        ))}
      </ul>
    </section>
  );
}

function SoonCard({ product, index, userEmail }: { product: Product; index: number; userEmail: string | null }) {
  const reduce = useReducedMotion();
  const { email, setEmail, state, error, submit } = useWaitlist(product.id, userEmail ?? "");
  const inputId = useId();
  const errorId = useId();
  // No pack photo yet: a blank pack with the name on its label
  const art = product.images[0]?.url ?? packFor(product.slug)?.mascot;
  const launch = product.launchAt ? new Date(product.launchAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : null;
  const joined = state === "done" || state === "already";

  return (
    <motion.li
      className={`rs-soon-card rs-tone-${product.tone}`}
      initial={reduce ? false : { opacity: 0, y: 50, rotate: -1.5 }}
      whileInView={{ opacity: 1, y: 0, rotate: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.8, ease: EASE, delay: index * 0.1 }}
    >
      <div className="rs-soon-media">
        <span className="rs-soon-stamp">{launch ? `Lands ${launch}` : "Coming soon"}</span>
        {art ? (
          <img className="rs-pack-shot" src={art} alt="" loading="lazy" />
        ) : (
          <span className="rs-soon-pack" aria-hidden="true">
            <span className="rs-soon-pack-label">
              <small>The Root Story</small>
              <b>{product.name}</b>
              {product.tag && <i>{product.tag}</i>}
            </span>
          </span>
        )}
      </div>
      <div className="rs-soon-body">
        <h3>
          <Link href={`/products/${product.slug}`}>{product.name}</Link>
          {product.tag && <span className="rs-flavour">{product.tag}</span>}
        </h3>
        {product.note && <p className="rs-note">{product.note}</p>}
        <AnimatePresence mode="wait" initial={false}>
          {joined ? (
            <motion.p key="done" className="rs-soon-done" role="status" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <Check /> {state === "already" ? "You're already on the list." : "You're on the list. We'll email you when it lands."}
            </motion.p>
          ) : (
            <motion.form key="form" className="rs-soon-form" onSubmit={submit} noValidate exit={{ opacity: 0, y: -8 }}>
              <label htmlFor={inputId} className="rs-sr">
                Email me when {product.name} lands
              </label>
              <input
                id={inputId}
                type="email"
                autoComplete="email"
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
              />
              <button type="submit" className="rs-btn rs-btn-sm" disabled={state === "busy"}>
                {state === "busy" ? "JOINING…" : "NOTIFY ME"}
              </button>
              {error && (
                <p id={errorId} className="rs-error">
                  {error}
                </p>
              )}
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </motion.li>
  );
}
