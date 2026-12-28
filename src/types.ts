/** One cart line: a sku, the price of one unit in EGP and how many units. */
export interface CartItem {
  readonly sku: string;
  readonly unitPrice: number;
  readonly quantity: number;
}

/** A coupon from the catalog. A percent coupon sets percentOff, a flat coupon sets flatOff. */
export interface Coupon {
  readonly code: string;
  readonly percentOff?: number;
  readonly flatOff?: number;
  readonly minSubtotal?: number;
}

/** Pricing settings read from the environment on every call (R9). */
export interface PricingConfig {
  readonly vatRate: number;
  readonly freeShippingThreshold: number;
}

/** The order breakdown returned by calculateOrder and priceOrder (R8). */
export interface OrderBreakdown {
  readonly subtotal: number;
  readonly tierDiscount: number;
  readonly couponDiscount: number;
  readonly discountedAmount: number;
  readonly vat: number;
  readonly shipping: number;
  readonly total: number;
}
