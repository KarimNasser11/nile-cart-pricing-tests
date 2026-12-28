import { beforeEach, describe, expect, test } from 'vitest';
import { lineTotal, round2, subtotal, tierDiscountPercent } from '../src/pricing';
import { aCartItem, aKeyboard, aMouse } from './builders';

describe('R1 lineTotal', () => {
  let mouse: ReturnType<typeof aMouse>;

  beforeEach(() => {
    mouse = aMouse();
  });

  test('multiplies unit price by quantity', () => {
    // 250.00 x 2 = 500.00
    expect(lineTotal(mouse)).toBe(500);
  });

  test('keeps the result at 2 decimals', () => {
    // 19.99 x 3 = 59.97
    expect(lineTotal(aCartItem({ unitPrice: 19.99, quantity: 3 }))).toBe(59.97);
  });

  test('rounds a third decimal up at the line level', () => {
    // 1.005 x 1 = 1.005, which is 1.01 at 2 decimals
    expect(lineTotal(aCartItem({ unitPrice: 1.005, quantity: 1 }))).toBe(1.01);
  });

  test('accepts a quantity of exactly 1', () => {
    // 600.00 x 1 = 600.00, the lowest allowed quantity
    expect(lineTotal(aKeyboard())).toBe(600);
  });

  test('accepts a unit price of exactly 0', () => {
    // 0.00 x 2 = 0.00, the lowest allowed price
    expect(lineTotal(aCartItem({ unitPrice: 0, quantity: 2 }))).toBe(0);
  });

  test.each([
    { label: 'zero', quantity: 0 },
    { label: 'a fraction', quantity: 1.5 },
    { label: 'a negative number', quantity: -2 },
  ])('rejects a quantity that is $label', ({ quantity }) => {
    expect(() => lineTotal(aCartItem({ sku: 'MOUSE', quantity }))).toThrow(RangeError);
  });

  test.each([
    { label: 'negative', unitPrice: -1 },
    { label: 'not a number', unitPrice: Number.NaN },
    { label: 'infinite', unitPrice: Number.POSITIVE_INFINITY },
  ])('rejects a unit price that is $label', ({ unitPrice }) => {
    expect(() => lineTotal(aCartItem({ sku: 'MOUSE', unitPrice }))).toThrow(RangeError);
  });

  test('names the sku, the rule and the value received in the error message', () => {
    expect(() => lineTotal(aCartItem({ sku: 'MOUSE', quantity: 0 }))).toThrow(
      /sku MOUSE: quantity must be a whole number of 1 or more, received 0/,
    );
  });

  test('names the price rule and the value received in the error message', () => {
    expect(() => lineTotal(aCartItem({ sku: 'KEYBOARD', unitPrice: -5 }))).toThrow(
      /sku KEYBOARD: unitPrice must be a finite number of 0 or more, received -5/,
    );
  });
});

describe('R2 subtotal', () => {
  test('an empty cart is 0', () => {
    expect(subtotal([])).toBe(0);
  });

  test('a single line is its own line total', () => {
    // 250.00 x 2 = 500.00
    expect(subtotal([aMouse()])).toBe(500);
  });

  test('adds every line total', () => {
    // 250 x 2 = 500 and 600 x 1 = 600, so 500 + 600 = 1100
    expect(subtotal([aMouse(), aKeyboard()])).toBe(1100);
  });

  test('adds line totals without floating point drift', () => {
    // 0.10 + 0.20 is 0.30000000000000004 in binary floating point, so the subtotal must be 0.30
    const tenPiastres = aCartItem({ unitPrice: 0.1, quantity: 1 });
    const twentyPiastres = aCartItem({ unitPrice: 0.2, quantity: 1 });
    expect(subtotal([tenPiastres, twentyPiastres])).toBe(0.3);
  });

  test('rounds the total to 2 decimals after adding', () => {
    // 1.01 + 1.01 = 2.02
    const first = aCartItem({ unitPrice: 1.005, quantity: 1 });
    const second = aCartItem({ unitPrice: 1.005, quantity: 1 });
    expect(subtotal([first, second])).toBe(2.02);
  });
});

describe('R3 tierDiscountPercent', () => {
  test.each([
    { total: 0, expected: 0, why: 'an empty cart has no tier' },
    { total: 499.99, expected: 0, why: 'one piastre below the first tier' },
    { total: 500, expected: 10, why: 'the first tier starts at exactly 500' },
    { total: 999.99, expected: 10, why: 'one piastre below the second tier' },
    { total: 1000, expected: 15, why: 'the second tier starts at exactly 1000' },
    { total: 1500, expected: 15, why: 'well inside the second tier' },
  ])('a subtotal of $total gives $expected percent because $why', ({ total, expected }) => {
    expect(tierDiscountPercent(total)).toBe(expected);
  });

  test('tiers never add together', () => {
    // 1500 is 15 percent, not 10 + 15 = 25 percent
    expect(tierDiscountPercent(1500)).not.toBe(25);
  });
});

describe('round2', () => {
  test('rounds a half piastre up', () => {
    expect(round2(1.005)).toBe(1.01);
  });

  test('leaves a value that already has 2 decimals alone', () => {
    expect(round2(841.5)).toBe(841.5);
  });
});
