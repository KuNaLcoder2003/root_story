"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useStore } from "@/components/store";
import { Alert } from "@/components/ui";
import { Arrow, Check, FlipIcon, ShieldIcon, Star, TruckIcon } from "@/components/landing/icons";
import { EASE } from "@/components/landing/motion";
import { NUTRIENTS, packFor, SERVING } from "@/components/landing/content";
import { formatRupees } from "@/lib/money";
import { CATEGORY_LABEL } from "@/lib/products";
import type { Product } from "@/lib/types";

export function ProductDetail({ product, userEmail }: { product: Product; userEmail: string | null }) {
  const { add, openCart, totals, shippingRules } = useStore();
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [buyVisible, setBuyVisible] = useState(true);
  const buyRef = useRef<HTMLDivElement>(null);
  const pack = packFor(product.slug);
  const comingSoon = product.status === "waitlist";
  const maxQty = Math.min(20, Math.max(product.stock, 0));
  const soldOut = !comingSoon && product.stock <= 0;
  const canBuy = !comingSoon && !soldOut;
  // A front and a back shot flip like the real pack; anything else is a photo gallery
  const flipMode = Boolean(pack && product.images.length === 2);
  const image = product.images[active] ?? product.images[0];
  const compareAt = product.compareAtPaise && product.compareAtPaise > product.pricePaise ? product.compareAtPaise : null;
  const afterAdd = totals.subtotalPaise + product.pricePaise * qty;
  const leftForFree = product.category === "box" || totals.freeDelivery ? 0 : Math.max(shippingRules.freeDeliveryFromPaise - afterAdd, 0);

  // Sticky add bar on phones once the main buy button scrolls away
  useEffect(() => {
    const el = buyRef.current;
    if (!el || !canBuy) return;
    const io = new IntersectionObserver(([e]) => setBuyVisible(e.isIntersecting || e.boundingClientRect.top > 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [canBuy]);

  const addToJhola = (quantity = qty) => {
    add(product, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <>
      <div className={`rs-pdp rs-tone-${product.tone}`}>
        <div className="rs-gallery">
          <div className="rs-gallery-stage">
            {pack && <span className="rs-sticker-badge">{pack.badge}</span>}
            {flipMode ? (
              <button
                type="button"
                className="rs-flipper rs-gallery-flipper"
                onClick={() => setActive((a) => (a === 0 ? 1 : 0))}
                aria-pressed={active === 1}
                aria-label={`Flip the pack to see the ${active === 0 ? "back" : "front"}`}
              >
                <motion.span
                  className="rs-flipper-inner"
                  animate={{ rotateY: active === 1 ? 180 : 0 }}
                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 15, mass: 1 }}
                >
                  {product.images.map((img, i) => (
                    <span key={img.url + i} className={`rs-flipper-side${i === 1 ? " rs-flipper-back" : ""}`}>
                      <img className="rs-pack-shot" src={img.url} alt={img.alt} />
                    </span>
                  ))}
                </motion.span>
              </button>
            ) : (
              <div className="rs-gallery-main">
                <AnimatePresence mode="wait" initial={false}>
                  {image && (
                    <motion.img
                      key={image.url}
                      className="rs-pack-shot"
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
            )}
            {flipMode && (
              <p className="rs-flip-hint">
                <FlipIcon /> Tap the pack to flip it
              </p>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="rs-gallery-thumbs" role="group" aria-label="Product photos">
              {product.images.map((img, i) => (
                <button key={img.url + i} type="button" aria-current={i === active} aria-label={flipMode ? (i === 0 ? "Front of pack" : "Back of pack") : `Photo ${i + 1}`} onClick={() => setActive(i)}>
                  <img src={img.url} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rs-pdp-info">
          <div>
            <p className="rs-kicker">{comingSoon ? "Coming soon" : (pack?.kicker ?? CATEGORY_LABEL[product.category])}</p>
            <h1 className="rs-pdp-title">{product.name}</h1>
            <div className="rs-pdp-meta">
              {product.tag && <span className="rs-flavour">{product.tag}</span>}
              {product.rating !== null ? (
                <span className="rs-rating" aria-label={`Rated ${product.rating} out of 5`}>
                  <Star /> {product.rating}
                </span>
              ) : (
                <span className="rs-rating rs-fresh">New batch</span>
              )}
              <span className="rs-pdp-size">{product.sizeLabel}</span>
            </div>
          </div>

          <p className="rs-lead rs-pdp-note">{product.note || product.description}</p>

          {product.facts.length > 0 && (
            <ul className="rs-pdp-facts">
              {product.facts.slice(0, 3).map(([label, value]) => (
                <li key={label}>
                  <b>{value}</b>
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          )}

          <p className="rs-pdp-price">
            {formatRupees(product.pricePaise)}
            {compareAt && <s>{formatRupees(compareAt)}</s>}
            <small>/ {product.sizeLabel} · prices include GST</small>
          </p>

          {comingSoon ? (
            <WaitlistForm product={product} userEmail={userEmail} />
          ) : soldOut ? (
            <Alert tone="warn">Sold out for now. New batches drop often, so check back soon.</Alert>
          ) : (
            <>
              <div className="rs-pdp-buy" ref={buyRef}>
                <div className="rs-stepper" role="group" aria-label="Quantity">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="One less">
                    −
                  </button>
                  <output aria-live="polite">{qty}</output>
                  <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} aria-label="One more">
                    +
                  </button>
                </div>
                <button type="button" className={`rs-btn rs-add${added ? " is-added" : ""}`} onClick={() => addToJhola()}>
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
              <p className="rs-pdp-nudge" aria-live="polite">
                {leftForFree === 0 ? (
                  <>
                    <Check draw={false} /> Ships free with this
                  </>
                ) : (
                  <>Add {formatRupees(leftForFree)} more for free delivery</>
                )}
              </p>
              {product.stock > 0 && product.stock <= 10 && <p className="rs-stock-note">Only {product.stock} left in this batch</p>}
            </>
          )}

          <ul className="rs-trust rs-pdp-trust">
            <li>
              <TruckIcon /> Ships in 24 hours
            </li>
            <li>
              <ShieldIcon /> Secure UPI &amp; card payments
            </li>
            <li>No maida · No palm oil</li>
          </ul>

          {product.description && product.description !== product.note && <p className="rs-pdp-desc">{product.description}</p>}

          <section className="rs-backpack rs-ticket" aria-labelledby="backpack-title">
            <h2 id="backpack-title">Back of the pack</h2>
            {pack && (
              <table className="rs-back-table">
                <caption className="rs-sr">Nutrition information</caption>
                <thead>
                  <tr>
                    <th scope="col">Per</th>
                    <th scope="col">25g serve</th>
                    <th scope="col">100g</th>
                  </tr>
                </thead>
                <tbody>
                  {NUTRIENTS.map((n) => (
                    <tr key={n.key}>
                      <th scope="row">{n.label}</th>
                      <td>
                        {pack.nutrition[n.key][1].toFixed(n.decimals)} {n.unit}
                      </td>
                      <td>
                        {pack.nutrition[n.key][0].toFixed(n.decimals)} {n.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {!pack && product.facts.length > 0 && (
              <dl className="rs-facts">
                {product.facts.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {pack && <p className="rs-fine">{SERVING}.</p>}
            {product.ingredients && (
              <p className="rs-ingredients">
                <strong>Ingredients:</strong> {product.ingredients}
              </p>
            )}
            {pack && (
              <p className="rs-ingredients">
                <strong>Allergens:</strong> {pack.allergens}
              </p>
            )}
            {pack && <p className="rs-pun">{pack.pun}</p>}
          </section>

          <Link href="/#shop" className="rs-link">
            SEE ALL THE SNACKS <Arrow />
          </Link>
        </div>
      </div>

      {/* Phones: keep the buy button in reach once it scrolls away */}
      <AnimatePresence>
        {canBuy && !buyVisible && (
          <motion.div
            className="rs-sticky-buy rs-sticky-pdp"
            role="region"
            aria-label="Quick add"
            initial={{ y: "140%" }}
            animate={{ y: 0 }}
            exit={{ y: "140%" }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <p className="rs-sticky-copy">
              <b>
                {product.name}
                {product.tag ? ` · ${product.tag}` : ""}
              </b>
              <small>
                {formatRupees(product.pricePaise)} · {product.sizeLabel}
              </small>
            </p>
            <button type="button" className="rs-btn rs-btn-sm" onClick={() => addToJhola(1)}>
              ADD · {formatRupees(product.pricePaise)}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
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
    <section className="rs-waitlist rs-ticket" id="waitlist" aria-labelledby="waitlist-title">
      <h2 id="waitlist-title">Join the waitlist</h2>
      <p>{launch ? `Expected around ${launch}. ` : ""}We&apos;ll email you once, when it&apos;s ready to order.</p>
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
