"use client";

import { INSTAGRAM, REVIEWS } from "./content";
import { Reveal, SectionHeading } from "./motion";
import { Arrow } from "./icons";

/* Real people. Real crunch. — an endless, hover-to-pause wall of posts.
   Hidden automatically while REVIEWS is empty. */

export function CrunchWall() {
  if (REVIEWS.length === 0) return null;

  // Repeat the list so the loop is always wider than the screen
  const repeats = Math.max(2, Math.ceil(8 / REVIEWS.length));
  const loop = Array.from({ length: repeats }, () => REVIEWS).flat();

  return (
    <section className="rs-section rs-wall" id="wall" aria-labelledby="wall-title">
      <div className="rs-head">
        <SectionHeading id="wall-title" lines={["Real people.", "Real crunch."]} />
        <Reveal delay={0.25}>
          <a className="rs-link" href={INSTAGRAM.url} target="_blank" rel="noreferrer">
            TAG {INSTAGRAM.handle.toUpperCase()} TO GET FEATURED <Arrow />
          </a>
        </Reveal>
      </div>

      <Reveal className="rs-wall-viewport" delay={0.1}>
        <ul className="rs-wall-track" style={{ ["--rs-wall-duration" as string]: `${loop.length * 7}s` }}>
          {[...loop, ...loop].map((r, i) => (
            <li key={i} className="rs-post" aria-hidden={i >= loop.length || i >= REVIEWS.length}>
              <div className="rs-post-img">
                <img src={r.img} alt="" loading="lazy" />
              </div>
              <blockquote>{r.quote}</blockquote>
              <p className="rs-post-by">
                {r.handle} · {r.product}
              </p>
            </li>
          ))}
        </ul>
      </Reveal>

      <p className="rs-fine rs-wall-note">Ratings and reviews come only from verified orders.</p>
    </section>
  );
}
