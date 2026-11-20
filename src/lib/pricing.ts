import type { Category } from "./types";

export interface PriceLine {
  unitPricePaise: number;
  quantity: number;
  category: Category;
}

export interface ShippingRules {
  freeDeliveryFromPaise: number;
  shippingFeePaise: number;
}

export interface Totals {
  subtotalPaise: number;
  shippingPaise: number;
  discountPaise: number;
  totalPaise: number;
  freeDelivery: boolean;
  /** How much more to spend for free delivery (0 once unlocked) */
  remainingForFreePaise: number;
  itemCount: number;
}

export const MAX_QTY_PER_LINE = 20;
export const MAX_LINES = 30;

/** Single source of truth for order maths, used by the jhola, checkout and the server */
export function computeTotals(lines: PriceLine[], rules: ShippingRules): Totals {
  const subtotalPaise = lines.reduce((sum, l) => sum + l.unitPricePaise * l.quantity, 0);
  const itemCount = lines.reduce((n, l) => n + l.quantity, 0);
  const hasBox = lines.some((l) => l.category === "box" && l.quantity > 0);
  const freeDelivery = itemCount > 0 && (hasBox || subtotalPaise >= rules.freeDeliveryFromPaise);
  const shippingPaise = itemCount === 0 || freeDelivery ? 0 : rules.shippingFeePaise;
  const discountPaise = 0;
  return {
    subtotalPaise,
    shippingPaise,
    discountPaise,
    totalPaise: subtotalPaise + shippingPaise - discountPaise,
    freeDelivery,
    remainingForFreePaise: freeDelivery ? 0 : Math.max(rules.freeDeliveryFromPaise - subtotalPaise, 0),
    itemCount,
  };
}
