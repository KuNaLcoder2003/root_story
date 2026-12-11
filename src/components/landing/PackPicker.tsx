"use client";

import { useRef, type KeyboardEvent } from "react";
import { formatRupees } from "@/lib/money";
import { isBuyable } from "@/lib/products";
import type { Product } from "@/lib/types";

/** Pack of 2 / 3 / 4 for one flavour. Each option is its own product with its own price. */
export function PackPicker({ options, value, onChange }: { options: Product[]; value: Product; onChange: (p: Product) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = Math.max(
    options.findIndex((o) => o.id === value.id),
    0,
  );

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : options.length - 1)) % options.length;
    onChange(options[next]);
    refs.current[next]?.focus();
  };

  return (
    <div className="rs-sizes" role="radiogroup" aria-label="Pack size" style={{ ["--n" as string]: options.length, ["--i" as string]: active }}>
      <span className="rs-sizes-pill" aria-hidden="true" />
      {options.map((o, i) => (
        <button
          key={o.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={i === active}
          tabIndex={i === active ? 0 : -1}
          onClick={() => onChange(o)}
          onKeyDown={(e) => onKey(e, i)}
        >
          Pack of {o.packCount}
          <small>{isBuyable(o) ? formatRupees(o.pricePaise) : "Sold out"}</small>
        </button>
      ))}
    </div>
  );
}
