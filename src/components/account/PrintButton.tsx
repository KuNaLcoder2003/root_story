"use client";

export function PrintButton() {
  return (
    <button type="button" className="rs-btn rs-btn-ink" onClick={() => window.print()}>
      PRINT OR SAVE AS PDF
    </button>
  );
}
