import type { CartItem, Coupon, OrderBreakdown } from './types';
import { findCoupon, applyCoupon } from './coupons';
import { readPricingConfig } from './config';
import { round2, subtotal, tierDiscountPercent } from './pricing';

const SHIPPING_FEE = 50;

/**
 * R7: 0 for an empty cart, 0 when the amount after all discounts reaches the threshold,
 * otherwise 50. The threshold is compared with the discounted amount, before VAT.
 */
export function shippingFee(
  discountedAmount: number,
  itemCount: number,
  freeShippingThreshold: number,
): number {
  if (itemCount === 0) return 0;
  if (discountedAmount >= freeShippingThreshold) return 0;
  return SHIPPING_FEE;
}

/** R8: the full breakdown for a cart, with the tier discount applied before the coupon. */
export function calculateOrder(items: readonly CartItem[], couponCode?: string): OrderBreakdown {
  const itemsSubtotal = subtotal(items);
  if (items.length === 0) {
    return { subtotal: 0, tierDiscount: 0, couponDiscount: 0, discountedAmount: 0, vat: 0, shipping: 0, total: 0 };
  }

  const tierDiscount = round2((itemsSubtotal * tierDiscountPercent(itemsSubtotal)) / 100);
  const amountAfterTier = round2(itemsSubtotal - tierDiscount);

  let couponDiscount = 0;
  if (couponCode !== undefined && couponCode.trim() !== '') {
    const coupon = findCoupon(couponCode);
    couponDiscount = applyCoupon(amountAfterTier, itemsSubtotal, coupon);
  }

  const discountedAmount = Math.max(0, round2(amountAfterTier - couponDiscount));
  const config = readPricingConfig();
  const vat = round2(discountedAmount * config.vatRate);
  const itemCount = items.reduce((running, item) => running + item.quantity, 0);
  const shipping = shippingFee(discountedAmount, itemCount, config.freeShippingThreshold);
  const total = round2(discountedAmount + vat + shipping);

  return { subtotal: itemsSubtotal, tierDiscount, couponDiscount, discountedAmount, vat, shipping, total };
}

/** R10: a fake catalog lookup that takes about 50 ms and rejects for an unknown code. */
export async function fetchCoupon(code: string): Promise<Coupon> {
  await new Promise((resolve) => setTimeout(resolve, 50));
  return findCoupon(code);
}

/**
 * R10: awaits the coupon lookup and resolves with the same breakdown that calculateOrder
 * gives for the same inputs. The coupon returned by the lookup is passed on by its code.
 */
export async function priceOrder(items: readonly CartItem[], couponCode?: string): Promise<OrderBreakdown> {
  if (couponCode === undefined || couponCode.trim() === '') {
    return calculateOrder(items);
  }
  const coupon = await fetchCoupon(couponCode);
  return calculateOrder(items, coupon.code);
}
