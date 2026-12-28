import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { fetchCoupon } from '../src/order';
import { calculateOrder, priceOrder } from '../src/order';
import { theWorkedExampleCart } from './builders';

describe('R10 async pricing', () => {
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

  test('fetchCoupon resolves with the catalog coupon', async () => {
    const coupon = await fetchCoupon('save10');
    expect(coupon.code).toBe('SAVE10');
    expect(coupon.percentOff).toBe(10);
  });

  test('fetchCoupon rejects with the R4 unknown-code error', async () => {
    // The catch block is not empty: it asserts the message and fails if nothing is thrown.
    let caught: unknown;
    try {
      await fetchCoupon('SAVE99');
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(Error);
    expect((caught as Error).message).toMatch(/^Unknown coupon code: SAVE99/);
  });

  test('priceOrder resolves with the same breakdown as calculateOrder', async () => {
    const fromAsync = await priceOrder(theWorkedExampleCart(), 'SAVE10');
    const fromSync = calculateOrder(theWorkedExampleCart(), 'SAVE10');
    expect(fromAsync).toEqual(fromSync);
  });

  test('priceOrder without a coupon matches calculateOrder without a coupon', async () => {
    const fromAsync = await priceOrder(theWorkedExampleCart());
    expect(fromAsync).toEqual(calculateOrder(theWorkedExampleCart()));
  });

  test('priceOrder rejects for an unknown coupon code', async () => {
    let caught: unknown;
    try {
      await priceOrder(theWorkedExampleCart(), 'SAVE99');
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(Error);
    expect((caught as Error).message).toContain('Unknown coupon code');
  });

  test('priceOrder rejects when SAVE20 is used below its minimum', async () => {
    // One line at 600.00: subtotal 600, tier 10 percent = 60, remaining 540,
    // but SAVE20 needs a subtotal of 800, so the order is rejected.
    let caught: unknown;
    try {
      await priceOrder([{ sku: 'KEYBOARD', unitPrice: 600, quantity: 1 }], 'SAVE20');
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(Error);
    expect((caught as Error).message).toMatch(/SAVE20 needs a subtotal of at least 800, received 600/);
  });
});
