/* The cream wave from the bottom of every pack, used where a flavour-coloured
   section meets the page. Fills with the page colour. */

export function WaveTop({ flip = false }: { flip?: boolean }) {
  return (
    <svg className={`rs-wave rs-wave-top${flip ? " rs-wave-flip" : ""}`} viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0 H1440 V22 C1180 84 940 92 700 54 C460 16 230 14 0 52 Z" />
    </svg>
  );
}

export function WaveBottom({ flip = false }: { flip?: boolean }) {
  return (
    <svg className={`rs-wave rs-wave-bottom${flip ? " rs-wave-flip" : ""}`} viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 90 V58 C260 12 520 8 760 46 C1000 84 1220 80 1440 30 V90 Z" />
    </svg>
  );
}
