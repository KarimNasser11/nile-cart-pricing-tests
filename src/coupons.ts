import type { Coupon } from './types';
import { round2 } from './pricing';

/** The coupon catalog. SAVE20 carries the 800 EGP minimum from R4. */
const COUPONS: readonly Coupon[] = [
  { code: 'SAVE10', percentOff: 10 },
  { code: 'SAVE20', percentOff: 20, minSubtotal: 800 },
  { code: 'FLAT50', flatOff: 50 },
];

/** R4: trims the code and ignores letter case. An unknown code throws. */
export function findCoupon(code: string): Coupon {
  const normalized = code.trim().toUpperCase();
  const coupon = COUPONS.find((entry) => entry.code === normalized);
  if (coupon === undefined) {
    throw new Error(`Unknown coupon code: ${code}`);
  }
  return coupon;
}

/**
 * R4 and R5: the coupon is taken from the amount that remains after the tier discount.
 * A percent coupon is round2(remaining x percent / 100); FLAT50 is 50 or the remaining
 * amount when that is smaller. The discount is never more than the remaining amount.
 */
export function applyCoupon(
  amountAfterTier: number,
  subtotalBeforeDiscounts: number,
  coupon: Coupon,
): number {
  if (coupon.minSubtotal !== undefined && subtotalBeforeDiscounts < coupon.minSubtotal) {
    throw new Error(
      `Coupon ${coupon.code} needs a subtotal of at least ${coupon.minSubtotal}, received ${subtotalBeforeDiscounts}`,
    );
  }
  const rawDiscount =
    coupon.percentOff !== undefined
      ? round2((amountAfterTier * coupon.percentOff) / 100)
      : (coupon.flatOff ?? 0);
  return Math.min(rawDiscount, amountAfterTier);
}
