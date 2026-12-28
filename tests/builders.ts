import type { CartItem } from '../src/types';

/**
 * A fresh cart line every call, so a test that changes its own item can never affect
 * another test. Override only what the test cares about.
 */
export function aCartItem(overrides: Partial<CartItem> = {}): CartItem {
  return { sku: 'SKU-1', unitPrice: 100, quantity: 1, ...overrides };
}

/** Mouse at 250.00 x 2, the first line of the worked example in the brief. */
export function aMouse(overrides: Partial<CartItem> = {}): CartItem {
  return aCartItem({ sku: 'MOUSE', unitPrice: 250, quantity: 2, ...overrides });
}

/** Keyboard at 600.00 x 1, the second line of the worked example. */
export function aKeyboard(overrides: Partial<CartItem> = {}): CartItem {
  return aCartItem({ sku: 'KEYBOARD', unitPrice: 600, quantity: 1, ...overrides });
}

/** The brief's worked example cart: 250 x 2 plus 600 x 1, subtotal 1100. */
export function theWorkedExampleCart(): CartItem[] {
  return [aMouse(), aKeyboard()];
}
