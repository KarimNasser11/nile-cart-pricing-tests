import type { PricingConfig } from './types';

const DEFAULT_VAT_RATE = 0.14;
const DEFAULT_FREE_SHIPPING_THRESHOLD = 500;

function readNumber(name: string, raw: string): number {
  const text = raw.trim();
  const value = Number(text);
  if (text === '' || !Number.isFinite(value)) {
    throw new Error(`${name} must be a number, received "${raw}"`);
  }
  if (value < 0) {
    throw new Error(`${name} must not be negative, received "${raw}"`);
  }
  return value;
}

/**
 * R9: reads VAT_RATE (default 0.14) and FREE_SHIPPING_THRESHOLD (default 500) from
 * process.env on every call, never once at import time. A missing or empty variable uses
 * the default; an invalid value throws an Error naming the variable and the text received.
 */
export function readPricingConfig(): PricingConfig {
  const rawVatRate = process.env.VAT_RATE;
  const rawThreshold = process.env.FREE_SHIPPING_THRESHOLD;

  const vatRate =
    rawVatRate === undefined || rawVatRate.trim() === ''
      ? DEFAULT_VAT_RATE
      : readNumber('VAT_RATE', rawVatRate);
  if (vatRate > 1) {
    throw new Error(`VAT_RATE must be a number between 0 and 1, received "${String(rawVatRate)}"`);
  }

  const freeShippingThreshold =
    rawThreshold === undefined || rawThreshold.trim() === ''
      ? DEFAULT_FREE_SHIPPING_THRESHOLD
      : readNumber('FREE_SHIPPING_THRESHOLD', rawThreshold);

  return { vatRate, freeShippingThreshold };
}
