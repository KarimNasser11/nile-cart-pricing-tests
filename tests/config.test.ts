import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { readPricingConfig } from '../src/config';

describe('R9 readPricingConfig', () => {
  let savedVatRate: string | undefined;
  let savedThreshold: string | undefined;

  beforeEach(() => {
    savedVatRate = process.env.VAT_RATE;
    savedThreshold = process.env.FREE_SHIPPING_THRESHOLD;
    delete process.env.VAT_RATE;
    delete process.env.FREE_SHIPPING_THRESHOLD;
  });

  afterEach(() => {
    if (savedVatRate === undefined) delete process.env.VAT_RATE;
    else process.env.VAT_RATE = savedVatRate;
    if (savedThreshold === undefined) delete process.env.FREE_SHIPPING_THRESHOLD;
    else process.env.FREE_SHIPPING_THRESHOLD = savedThreshold;
  });

  test('uses 0.14 and 500 when neither variable is set', () => {
    expect(readPricingConfig()).toEqual({ vatRate: 0.14, freeShippingThreshold: 500 });
  });

  test('uses the defaults when the variables are empty strings', () => {
    process.env.VAT_RATE = '';
    process.env.FREE_SHIPPING_THRESHOLD = '   ';
    expect(readPricingConfig()).toEqual({ vatRate: 0.14, freeShippingThreshold: 500 });
  });

  test('reads the environment again on every call', () => {
    // First call sees the first value, second call sees the value set after the first call.
    // A module that read process.env once at import time would return 0.14 both times.
    process.env.VAT_RATE = '0.05';
    expect(readPricingConfig().vatRate).toBe(0.05);
    process.env.VAT_RATE = '0.2';
    expect(readPricingConfig().vatRate).toBe(0.2);
  });

  test('uses valid overrides for both settings', () => {
    process.env.VAT_RATE = '0.25';
    process.env.FREE_SHIPPING_THRESHOLD = '750';
    expect(readPricingConfig()).toEqual({ vatRate: 0.25, freeShippingThreshold: 750 });
  });

  test('accepts a VAT rate of exactly 1 and a threshold of exactly 0', () => {
    process.env.VAT_RATE = '1';
    process.env.FREE_SHIPPING_THRESHOLD = '0';
    expect(readPricingConfig()).toEqual({ vatRate: 1, freeShippingThreshold: 0 });
  });

  test('rejects a VAT rate that is not a number and names the variable and the text', () => {
    process.env.VAT_RATE = 'abc';
    expect(() => readPricingConfig()).toThrow(/VAT_RATE must be a number, received "abc"/);
  });

  test('rejects a VAT rate above 1', () => {
    process.env.VAT_RATE = '1.5';
    expect(() => readPricingConfig()).toThrow(/VAT_RATE must be a number between 0 and 1, received "1.5"/);
  });

  test('rejects a negative VAT rate', () => {
    process.env.VAT_RATE = '-0.1';
    expect(() => readPricingConfig()).toThrow(/VAT_RATE must not be negative, received "-0.1"/);
  });

  test('rejects a threshold that is not a number', () => {
    process.env.FREE_SHIPPING_THRESHOLD = 'five hundred';
    expect(() => readPricingConfig()).toThrow(/FREE_SHIPPING_THRESHOLD must be a number, received "five hundred"/);
  });

  test('rejects a negative threshold', () => {
    process.env.FREE_SHIPPING_THRESHOLD = '-1';
    expect(() => readPricingConfig()).toThrow(/FREE_SHIPPING_THRESHOLD must not be negative, received "-1"/);
  });
});
