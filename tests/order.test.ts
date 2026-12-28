import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { calculateOrder, shippingFee } from '../src/order';
import { aCartItem, aKeyboard, aMouse, theWorkedExampleCart } from './builders';

describe('R6 VAT and R7 shipping inside the breakdown', () => {
  let savedVatRate: string | undefined;
  let savedThreshold: string | undefined;

  beforeEach(() => {
    savedVatRate = process.env.VAT_RATE;
    savedThreshold = process.env.FREE_SHIPPING_THRESHOLD;
    process.env.VAT_RATE = '0.14';
    process.env.FREE_SHIPPING_THRESHOLD = '500';
  });

  afterEach(() => {
    if (savedVatRate === undefined) delete process.env.VAT_RATE;
    else process.env.VAT_RATE = savedVatRate;
    if (savedThreshold === undefined) delete process.env.FREE_SHIPPING_THRESHOLD;
    else process.env.FREE_SHIPPING_THRESHOLD = savedThreshold;
  });

  test('VAT is 14 percent of the discounted amount', () => {
    // discounted 841.50 x 0.14 = 117.81
    expect(calculateOrder(theWorkedExampleCart(), 'SAVE10').vat).toBe(117.81);
  });

  test('shipping is not taxed', () => {
    // subtotal 250, no tier, no coupon: discounted 250, vat 35.00, shipping 50, total 335.00
    // If shipping were taxed the vat would be 42.00 and the total 342.00
    const breakdown = calculateOrder([aMouse({ quantity: 1 })]);
    expect(breakdown.vat).toBe(35);
    expect(breakdown.shipping).toBe(50);
    expect(breakdown.total).toBe(335);
  });

  test.each([
    { discounted: 450, itemCount: 1, expected: 50, why: 'just below the threshold' },
    { discounted: 500, itemCount: 1, expected: 0, why: 'exactly at the threshold' },
    { discounted: 499.99, itemCount: 2, expected: 50, why: 'one piastre below the threshold' },
    { discounted: 0, itemCount: 0, expected: 0, why: 'an empty cart never pays shipping' },
    { discounted: 1200, itemCount: 3, expected: 0, why: 'well above the threshold' },
  ])('shipping for $discounted with $itemCount items is $expected because $why', ({ discounted, itemCount, expected }) => {
    expect(shippingFee(discounted, itemCount, 500)).toBe(expected);
  });
});

describe('R8 calculateOrder', () => {
  let savedVatRate: string | undefined;
  let savedThreshold: string | undefined;

  beforeEach(() => {
    savedVatRate = process.env.VAT_RATE;
    savedThreshold = process.env.FREE_SHIPPING_THRESHOLD;
    process.env.VAT_RATE = '0.14';
    process.env.FREE_SHIPPING_THRESHOLD = '500';
  });

  afterEach(() => {
    if (savedVatRate === undefined) delete process.env.VAT_RATE;
    else process.env.VAT_RATE = savedVatRate;
    if (savedThreshold === undefined) delete process.env.FREE_SHIPPING_THRESHOLD;
    else process.env.FREE_SHIPPING_THRESHOLD = savedThreshold;
  });

  test('the worked example from the brief breaks down exactly', () => {
    // Mouse 250.00 x 2 = 500.00, Keyboard 600.00 x 1 = 600.00, so subtotal 1100.00
    // Tier: 1100 is at least 1000, so 15 percent: 1100 x 15 / 100 = 165.00
    // Remaining after the tier: 1100 - 165 = 935.00
    // SAVE10 on the remaining amount: 935 x 10 / 100 = 93.50
    // Discounted amount: 935 - 93.50 = 841.50
    // VAT at 0.14: 841.50 x 0.14 = 117.81
    // Shipping: 841.50 is at least 500, so 0
    // Total: 841.50 + 117.81 + 0 = 959.31
    expect(calculateOrder(theWorkedExampleCart(), 'SAVE10')).toEqual({
      subtotal: 1100,
      tierDiscount: 165,
      couponDiscount: 93.5,
      discountedAmount: 841.5,
      vat: 117.81,
      shipping: 0,
      total: 959.31,
    });
  });

  test('a subtotal of exactly 500 gives a total of 563', () => {
    // Subtotal 500.00, tier 10 percent: 500 x 10 / 100 = 50.00, remaining 450.00
    // No coupon, so discounted amount 450.00
    // VAT: 450 x 0.14 = 63.00
    // Shipping: 450.00 is below 500, so 50.00 (the threshold uses the discounted amount)
    // Total: 450 + 63 + 50 = 563.00
    const cart = [aCartItem({ sku: 'DESK', unitPrice: 250, quantity: 2 })];
    expect(calculateOrder(cart).total).toBe(563);
  });

  test('an empty cart returns 0 for every field', () => {
    expect(calculateOrder([])).toEqual({
      subtotal: 0,
      tierDiscount: 0,
      couponDiscount: 0,
      discountedAmount: 0,
      vat: 0,
      shipping: 0,
      total: 0,
    });
  });

  test('the tier discount is an amount in EGP, not a percentage', () => {
    // 1100 x 15 / 100 = 165.00, not 15
    expect(calculateOrder(theWorkedExampleCart()).tierDiscount).toBe(165);
  });

  test('no coupon leaves the coupon discount at 0', () => {
    expect(calculateOrder(theWorkedExampleCart()).couponDiscount).toBe(0);
  });

  test('the coupon is taken after the tier, not before', () => {
    // If SAVE10 were taken from the subtotal first: 1100 - 110 = 990, then 15 percent = 148.50,
    // which would give a discounted amount of 841.50 by a different route but a different
    // coupon discount (110 instead of 93.50) and a different tier (148.50 instead of 165.00).
    const breakdown = calculateOrder(theWorkedExampleCart(), 'SAVE10');
    expect(breakdown.couponDiscount).toBe(93.5);
    expect(breakdown.tierDiscount).toBe(165);
  });
});

describe('R11 no side effects', () => {
  let savedVatRate: string | undefined;

  beforeEach(() => {
    savedVatRate = process.env.VAT_RATE;
    process.env.VAT_RATE = '0.14';
  });

  afterEach(() => {
    if (savedVatRate === undefined) delete process.env.VAT_RATE;
    else process.env.VAT_RATE = savedVatRate;
  });

  test('does not change the items array or the item objects', () => {
    const cart = theWorkedExampleCart();
    const before = structuredClone(cart);
    calculateOrder(cart, 'SAVE10');
    expect(cart).toEqual(before);
    expect(cart).toHaveLength(2);
  });

  test('does not reorder the items array', () => {
    const cart = [aKeyboard(), aMouse()];
    calculateOrder(cart, 'SAVE10');
    expect(cart.map((item) => item.sku)).toEqual(['KEYBOARD', 'MOUSE']);
  });

  test('does not change the coupon object it is given', () => {
    const coupon = { code: 'SAVE10', percentOff: 10 };
    const before = structuredClone(coupon);
    calculateOrder(theWorkedExampleCart(), coupon.code);
    expect(coupon).toEqual(before);
  });
});
