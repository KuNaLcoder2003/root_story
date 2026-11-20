/** ₹349, ₹1,299, ₹49.50 — Indian digit grouping, paise only when needed */
export function formatRupees(paise: number): string {
  const rupees = paise / 100;
  const whole = Number.isInteger(rupees);
  return (
    "₹" +
    rupees.toLocaleString("en-IN", {
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    })
  );
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}
