"use client";

import { INSTAGRAM, RATING_SUMMARY, REVIEWS, packFor } from "./content";
import { Reveal, SectionHeading } from "./motion";
import { Arrow, Check, Star } from "./icons";
import type { Product } from "@/lib/types";

/* Real people. Real crunch. — an endless, hover-to-pause wall of reviews.
   Hidden automatically while REVIEWS is empty. */

export function CrunchWall({ products }: { products: Product[] }) {
  if (REVIEWS.length === 0) return null;
  const tone = (slug: string) => products.find((p) => p.slug === slug)?.tone ?? "green";
  const label = (slug: string) => packFor(slug)?.short ?? products.find((p) => p.slug === slug)?.name ?? "";

  // Repeat the list so the loop is always wider than the screen
  const repeats = Math.max(2, Math.ceil(8 / REVIEWS.length));
  const loop = Array.from({ length: repeats }, () => REVIEWS).flat();

  return (
    <section className="rs-section rs-wall" id="reviews" aria-labelledby="wall-title">
      <div className="rs-head">
        <div>
          <p className="rs-kicker">Reviews</p>
          <SectionHeading id="wall-title" lines={["Real people.", "Real crunch."]} />
        </div>
        {RATING_SUMMARY ? (
          <Reveal className="rs-rating-summary" delay={0.2}>
            <b>{RATING_SUMMARY.average.toFixed(1)}</b>
            <span>
              <span className="rs-stars" aria-hidden="true">
                <Star />
                <Star />
                <Star />
                <Star />
                <Star />
              </span>
              Average from {RATING_SUMMARY.count.toLocaleString("en-IN")} verified orders. Only buyers can leave a review.
            </span>
          </Reveal>
        ) : (
          <Reveal delay={0.25}>
            <a className="rs-link" href={INSTAGRAM.url} target="_blank" rel="noreferrer">
              TAG {INSTAGRAM.handle.toUpperCase()} TO GET FEATURED <Arrow />
            </a>
          </Reveal>
        )}
      </div>

      <Reveal className="rs-wall-viewport" delay={0.1}>
        <ul className="rs-wall-track" style={{ ["--rs-wall-duration" as string]: `${loop.length * 7}s` }}>
          {[...loop, ...loop].map((r, i) => (
            <li key={i} className={`rs-post rs-tone-${tone(r.slug)}`} aria-hidden={i >= REVIEWS.length}>
              <blockquote>{r.quote}</blockquote>
              <p className="rs-post-by">
                <span>
                  {r.name}
                  {r.verified && (
                    <span className="rs-verified">
                      <Check draw={false} /> Verified buyer
                    </span>
                  )}
                </span>
                <span className="rs-flavour">{label(r.slug)}</span>
              </p>
            </li>
          ))}
        </ul>
      </Reveal>

      <p className="rs-fine rs-wall-note">Ratings and reviews come only from verified orders.</p>
    </section>
  );
}
