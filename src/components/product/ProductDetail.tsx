"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/components/store";
import { Alert } from "@/components/ui";
import { Arrow, Check } from "@/components/landing/icons";
import { EASE } from "@/components/landing/motion";
import { DRAFT_NOTE } from "@/components/landing/content";
import { formatRupees } from "@/lib/money";
import { CATEGORY_LABEL } from "@/lib/products";
import type { Product } from "@/lib/types";

export function ProductDetail({ product, userEmail }: { product: Product; userEmail: string | null }) {
  const { add, openCart } = useStore();
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const comingSoon = product.status === "waitlist";
  const maxQty = Math.min(20, Math.max(product.stock, 0));
  const soldOut = !comingSoon && product.stock <= 0;
  const image = product.images[active] ?? product.images[0];

  const addToJhola = () => {
    add(product, qty);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className={`rs-pdp rs-tone-${product.tone}`}>
      <div className="rs-gallery">
        <div className="rs-gallery-main">
          <AnimatePresence mode="wait" initial={false}>
            {image && (
              <motion.img
                key={image.url}
                src={image.url}
                alt={image.alt}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: EASE }}
              />
            )}
          </AnimatePresence>
        </div>
        {product.images.length > 1 && (
          <div className="rs-gallery-thumbs" role="group" aria-label="Product photos">
            {product.images.map((img, i) => (
              <button key={img.url + i} type="button" aria-current={i === active} aria-label={`Photo ${i + 1}`} onClick={() => setActive(i)}>
                <img src={img.url} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="rs-pdp-info">
        <div>
          <span className="rs-tag">{comingSoon ? "Coming soon" : product.tag || CATEGORY_LABEL[product.category]}</span>
          <h1 className="rs-pdp-title">{product.name}</h1>
        </div>
        <p className="rs-pdp-price">
          {formatRupees(product.pricePaise)}
          {product.compareAtPaise && product.compareAtPaise > product.pricePaise && <s>{formatRupees(product.compareAtPaise)}</s>}
          <small>/ {product.sizeLabel} · prices include GST</small>
        </p>
        <p className="rs-lead">{product.description || product.note}</p>

        {comingSoon ? (
          <WaitlistForm product={product} userEmail={userEmail} />
        ) : soldOut ? (
          <Alert tone="warn">Sold out for now. New batches drop often, so check back soon.</Alert>
        ) : (
          <>
            <div className="rs-pdp-buy">
              <div className="rs-stepper" role="group" aria-label="Quantity">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="One less">
                  −
                </button>
                <output aria-live="polite">{qty}</output>
                <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} aria-label="One more">
                  +
                </button>
              </div>
              <button type="button" className="rs-btn" onClick={addToJhola}>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span key={added ? "y" : "n"} className="rs-add-inner" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.2 }}>
                    {added ? (
                      <>
                        ADDED <Check />
                      </>
                    ) : (
                      <>ADD TO JHOLA · {formatRupees(product.pricePaise * qty)}</>
                    )}
                  </motion.span>
                </AnimatePresence>
              </button>
              {added && (
                <button type="button" className="rs-text-btn" onClick={openCart}>
                  View jhola
                </button>
              )}
            </div>
            {product.stock > 0 && product.stock <= 10 && <p className="rs-stock-note">Only {product.stock} left in this batch</p>}
          </>
        )}

        <section className="rs-backpack" aria-labelledby="backpack-title">
          <h2 id="backpack-title">Back of the pack</h2>
          <p className="rs-ingredients">
            <strong>Ingredients:</strong> {product.ingredients}
          </p>
          {product.facts.length > 0 && (
            <dl className="rs-facts">
              {product.facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="rs-draft">{DRAFT_NOTE}</p>
        </section>

        <Link href={`/?tab=${product.category}#shop`} className="rs-link">
          MORE {CATEGORY_LABEL[product.category].toUpperCase()} <Arrow />
        </Link>
      </div>
    </div>
  );
}

function WaitlistForm({ product, userEmail }: { product: Product; userEmail: string | null }) {
  const [email, setEmail] = useState(userEmail ?? "");
  const [state, setState] = useState<"idle" | "busy" | "done" | "already">("idle");
  const [error, setError] = useState("");
  const launch = product.launchAt ? new Date(product.launchAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setState("busy");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, email }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; alreadyJoined?: boolean };
      if (!res.ok) {
        setError(data.error ?? "Couldn't add you right now.");
        setState("idle");
        return;
      }
      setState(data.alreadyJoined ? "already" : "done");
    } catch {
      setError("You seem to be offline. Please try again.");
      setState("idle");
    }
  };

  return (
    <section className="rs-waitlist" id="waitlist" aria-labelledby="waitlist-title">
      <h2 id="waitlist-title">Join the waitlist</h2>
      <p>{launch ? `Expected around ${launch}. ` : ""}We'll email you once, when it's ready to order.</p>
      {state === "done" || state === "already" ? (
        <Alert tone="ok">{state === "already" ? "You're already on the list." : "You're on the list. We'll email you when it's in stock."}</Alert>
      ) : (
        <form onSubmit={submit} className="rs-field" noValidate>
          <label htmlFor="wl-email">Email</label>
          <div className="rs-field-inline">
            <input id="wl-email" type="email" className="rs-input" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={Boolean(error)} />
            <button type="submit" className="rs-btn" disabled={state === "busy"}>
              {state === "busy" ? "JOINING…" : "NOTIFY ME"}
            </button>
          </div>
          {error && <p className="rs-field-error">{error}</p>}
        </form>
      )}
    </section>
  );
}
