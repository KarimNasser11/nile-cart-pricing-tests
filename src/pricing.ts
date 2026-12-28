import type { CartItem } from './types';

/** Rounds to 2 decimals, the money precision used by every rule. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * R1: unitPrice x quantity rounded to 2 decimals.
 * quantity must be a whole number of 1 or more, unitPrice a finite number of 0 or more.
 */
export function lineTotal(item: CartItem): number {
  if (!Number.isInteger(item.quantity) || item.quantity < 1) {
    throw new RangeError(
      `Line total for sku ${item.sku}: quantity must be a whole number of 1 or more, received ${String(item.quantity)}`,
    );
  }
  if (!Number.isFinite(item.unitPrice) || item.unitPrice < 0) {
    throw new RangeError(
      `Line total for sku ${item.sku}: unitPrice must be a finite number of 0 or more, received ${String(item.unitPrice)}`,
    );
  }
  return round2(item.unitPrice * item.quantity);
}

/** R2: the sum of every line total, rounded to 2 decimals. An empty cart is 0. */
export function subtotal(items: readonly CartItem[]): number {
  const sum = items.reduce((running, item) => running + lineTotal(item), 0);
  return round2(sum);
}

/**
 * R3: 0 below 500, 10 from 500 up to but not including 1000, 15 from 1000 upward.
 * The tiers never add together: the amount falls in exactly one tier.
 */
export function tierDiscountPercent(subtotalAmount: number): number {
  if (subtotalAmount >= 1000) return 15;
  if (subtotalAmount >= 500) return 10;
  return 0;
}
