# CartGuard pricing requirements (Nile Gadgets)

Saved from the independent project brief so the tests, the pull requests and the fault log can
cite requirement ids.

## Functional requirements

- **R1 Line total.** `lineTotal(item)` returns `unitPrice x quantity` rounded to 2 decimals.
  `quantity` must be a whole number of 1 or more and `unitPrice` must be a finite number of 0
  or more. Otherwise it throws a `RangeError` whose message names the sku, the rule that was
  expected and the value received.
- **R2 Subtotal.** `subtotal(items)` is the sum of all line totals rounded to 2 decimals. An
  empty cart gives 0.
- **R3 Tier discount.** `tierDiscountPercent(subtotalAmount)` returns 0 below 500, 10 from 500
  up to but not including 1000, and 15 from 1000 upward. Tiers never add together.
- **R4 Coupons.** `findCoupon(code)` trims the code and ignores letter case. SAVE10 is 10% off.
  SAVE20 is 20% off and is allowed only when the subtotal before any discount is 800 or more.
  FLAT50 is 50 EGP off. An unknown code throws an `Error` whose message starts with
  'Unknown coupon code' and includes the code. `applyCoupon(amountAfterTier,
  subtotalBeforeDiscounts, coupon)` returns the coupon discount amount and throws an `Error`
  naming the coupon, the minimum of 800 and the subtotal received when SAVE20 is used below its
  minimum.
- **R5 Order of discounts.** The tier discount is taken first and the coupon is taken from the
  amount that remains. A percent coupon discount is `round2(remaining x percent / 100)`. The
  FLAT50 discount is 50, or the remaining amount if that is smaller. The discounted amount is
  never below 0.
- **R6 VAT.** `vat = round2(discountedAmount x vatRate)` with a default `vatRate` of 0.14.
  Shipping is not taxed.
- **R7 Shipping.** `shippingFee(discountedAmount, itemCount, freeShippingThreshold)` returns 0
  for an empty cart (itemCount 0), 0 when `discountedAmount` is greater than or equal to the
  threshold (default 500), and otherwise 50. The check uses the amount after all discounts and
  before VAT.
- **R8 Order breakdown.** `calculateOrder(items, couponCode?)` returns `{ subtotal,
  tierDiscount, couponDiscount, discountedAmount, vat, shipping, total }`. `tierDiscount` and
  `couponDiscount` are amounts in EGP, `discountedAmount = subtotal - tierDiscount -
  couponDiscount`, and `total = round2(discountedAmount + vat + shipping)`. An empty cart
  returns 0 for every field.
- **R9 Configuration.** `readPricingConfig()` reads `VAT_RATE` (default 0.14) and
  `FREE_SHIPPING_THRESHOLD` (default 500) from `process.env` every time it is called, never
  once at import time. A missing or empty variable uses the default. A value that is not a
  number, is negative, or is a `VAT_RATE` above 1 throws an `Error` naming the variable and the
  text received.
- **R10 Async pricing.** `fetchCoupon(code)` is async, waits about 50 ms to simulate a catalog
  service, and resolves with the `Coupon` or rejects with the R4 unknown-code `Error`.
  `priceOrder(items, couponCode?)` is async, awaits the lookup, and resolves with the same
  breakdown that `calculateOrder` gives for the same inputs.
- **R11 No side effects.** No function changes the items array, the item objects or the coupon
  objects it receives.

## Non-functional requirements

- `npm test` (`vitest run`) passes on a fresh clone after `npm install`, with no manual steps,
  on Windows, macOS and Linux.
- The whole suite runs in under 10 seconds, uses no network and no real clock, and uses no
  random data, so a result never changes between runs.
- Every test passes when its file is run alone, and no test depends on another test or on the
  run order.
- `npx tsc --noEmit` reports no errors, strict mode is on, and the code uses no `any` and no
  `@ts-ignore`.
- No secret, real credential or `.env` file is ever committed in any commit of the history.
- Named exports only, one clear responsibility per module, and descriptive camelCase names.
