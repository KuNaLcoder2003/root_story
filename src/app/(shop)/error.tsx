"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="rs-auth rs-lost">
      <div className="rs-auth-card rs-ticket" style={{ textAlign: "center" }}>
        <div className="rs-card-stripes" aria-hidden="true" />
        <img className="rs-lost-art" src="/images/mascots/spinach.webp" alt="" />
        <h1 className="rs-h2">
          <span className="rs-h-line">Something</span>
          <span className="rs-h-line rs-accent">went wrong</span>
        </h1>
        <p className="rs-lead" style={{ margin: "14px auto 24px" }}>
          Sorry about that. Your jhola is safe. Try again, or head back to the shop.
        </p>
        <div className="rs-form-actions" style={{ justifyContent: "center" }}>
          <button type="button" className="rs-btn" onClick={reset}>
            TRY AGAIN
          </button>
          <Link href="/" className="rs-btn rs-btn-ghost">
            HOME
          </Link>
        </div>
      </div>
    </div>
  );
}
