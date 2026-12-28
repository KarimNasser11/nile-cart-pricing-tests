import { describe, expect, test } from 'vitest';
import { applyCoupon, findCoupon } from '../src/coupons';

describe('R4 findCoupon', () => {
  test('finds SAVE10 as 10 percent off', () => {
    expect(findCoupon('SAVE10').percentOff).toBe(10);
  });

  test('trims the code before matching', () => {
    expect(findCoupon('  SAVE10  ').code).toBe('SAVE10');
  });

  test('ignores letter case', () => {
    expect(findCoupon('save10').code).toBe('SAVE10');
  });

  test('SAVE20 carries the 800 EGP minimum', () => {
    const coupon = findCoupon('SAVE20');
    expect(coupon.percentOff).toBe(20);
    expect(coupon.minSubtotal).toBe(800);
  });

  test('FLAT50 is 50 EGP off', () => {
    expect(findCoupon('FLAT50').flatOff).toBe(50);
  });

  test('an unknown code throws with a message that starts with Unknown coupon code', () => {
    expect(() => findCoupon('SAVE99')).toThrow(/^Unknown coupon code/);
  });

  test('the unknown-code message includes the code as it was sent', () => {
    expect(() => findCoupon('SAVE99')).toThrow(/SAVE99/);
  });
});

describe('R4 and R5 applyCoupon', () => {
  test('SAVE10 takes 10 percent of the amount left after the tier', () => {
    // remaining after tier 935.00, 935 x 10 / 100 = 93.50
    expect(applyCoupon(935, 1100, findCoupon('SAVE10'))).toBe(93.5);
  });

  test('SAVE20 takes 20 percent of the amount left after the tier', () => {
    // remaining 1000.00, 1000 x 20 / 100 = 200.00
    expect(applyCoupon(1000, 1000, findCoupon('SAVE20'))).toBe(200);
  });

  test('SAVE20 is allowed at a subtotal of exactly 800', () => {
    // remaining 720.00, 720 x 20 / 100 = 144.00
    expect(applyCoupon(720, 800, findCoupon('SAVE20'))).toBe(144);
  });

  test('SAVE20 below 800 throws an error naming the coupon, the minimum and the subtotal', () => {
    expect(() => applyCoupon(720, 799.99, findCoupon('SAVE20'))).toThrow(
      /SAVE20 needs a subtotal of at least 800, received 799\.99/,
    );
  });

  test('FLAT50 takes 50 from the amount left after the tier', () => {
    expect(applyCoupon(600, 600, findCoupon('FLAT50'))).toBe(50);
  });

  test('FLAT50 is capped at the amount left, so the discounted amount never goes below 0', () => {
    // 30.00 left is less than 50.00, so the discount is 30.00 and not 50.00
    expect(applyCoupon(30, 30, findCoupon('FLAT50'))).toBe(30);
  });

  test('the discount is never larger than the amount it is taken from', () => {
    expect(applyCoupon(0, 1000, findCoupon('SAVE10'))).toBe(0);
  });
});
