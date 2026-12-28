# Fault log

Every fault was seeded by hand in `src/`, one at a time, after the suite was green. For each
one I wrote down the test I expected to fail **before** running `npx vitest run`, read the
failure message to check it failed for the right reason, then reverted the file with
`git checkout -- <file>` and confirmed `git status` was clean before the next fault. No fault
is committed on any branch.

Faults were reverted, so the numbers below come from the runs recorded in this log, not from
the code you can read now.

| ID | File and change | Requirement broken | Test predicted to fail | Actual result | Killed or survived | Action |
|----|-----------------|--------------------|------------------------|---------------|--------------------|--------|
| F01 | `src/pricing.ts` `tierDiscountPercent`: `>= 500` changed to `> 500` | R3, first tier boundary | R3 row `total 500` | 2 failed, 70 passed. R3 row `total 500` and the R8 total-of-563 test both failed | killed | reverted |
| F02 | `src/pricing.ts` `tierDiscountPercent`: `>= 1000` changed to `>= 1001` | R3, second tier boundary | R3 row `total 1000` | 1 failed, 71 passed. R3 row `total 1000` failed | killed | reverted |
| F03 | `src/pricing.ts` `lineTotal`: the whole quantity validation block removed | R1, quantity validation | R1 quantity rows | 4 failed, 68 passed. The three quantity rows and the quantity message test failed | killed | reverted |
| F04 | `src/pricing.ts` `lineTotal`: the whole unitPrice validation block removed | R1, price validation | R1 unit price rows | 4 failed, 68 passed. The three price rows and the price message test failed | killed | reverted |
| F05 | `src/order.ts` `calculateOrder`: the coupon taken from `itemsSubtotal` instead of `amountAfterTier` (coupon before the tier) | R5, order of discounts | worked example `couponDiscount` | 3 failed, 69 passed. The worked example failed with couponDiscount 110 instead of 93.50, and the coupon-order test failed | killed | reverted |
| F06 | `src/pricing.ts` `lineTotal`: `round2(...)` removed from the return | R1, rounding | line total 1.005 rounds to 1.01 | 2 failed, 70 passed. The 1.005 test and the subtotal rounding test failed | killed | reverted |
| F07 | `src/order.ts` `calculateOrder`: `round2(...)` removed from the VAT calculation | R6, VAT rounding | worked example `vat` | 2 failed, 70 passed. The worked example failed with vat 117.81000000000002, and the VAT test failed | killed | reverted |
| F08 | `src/config.ts`: `DEFAULT_VAT_RATE` changed from `0.14` to `0.15` | R9, default configuration | config defaults test | 2 failed, 70 passed. Both default-value tests failed | killed | reverted |
| F09 | `src/order.ts` `priceOrder`: `await` removed from `fetchCoupon(couponCode)` | R10, async pricing | async priceOrder tests | 3 failed, 69 passed. Every priceOrder test failed because the promise was used as a coupon | killed | reverted |
| F10 | `src/order.ts` `shippingFee`: `discountedAmount >= freeShippingThreshold` changed to `>` | R7, free-shipping boundary | shipping row `discounted 500` | 1 failed, 71 passed. The row at exactly the threshold failed | killed | reverted |
| F11 | `src/order.ts` `calculateOrder`: `(items as CartItem[]).sort(...)` added before the subtotal, so the caller's array is reordered | R11, no side effects | R11 items-not-reordered test | 1 failed, 71 passed. The reorder test failed | killed | reverted |
| F12 | `src/coupons.ts` `findCoupon`: `.toUpperCase()` removed, so matching is case sensitive | R4, case-insensitive coupon code | findCoupon ignores letter case | 2 failed, 70 passed. The case test and the async `fetchCoupon('save10')` test failed | killed | reverted |
| F13 | `src/order.ts`: `SHIPPING_FEE` changed from `50` to `45` | R7, shipping amount | shipping rows expecting 50 | 4 failed, 68 passed. Both shipping rows, the shipping-is-not-taxed test and the total-of-563 test failed | killed | reverted |
| F14 | `src/pricing.ts` `subtotal`: `round2(sum)` changed to `sum` | R2, subtotal rounding | none predicted: every line total was already rounded, so I expected this to survive | 0 failed, 72 passed. Survived: the suite had no case where rounding the sum changes the result | survived | strengthened, see below |

## The survivor and how it was killed

F14 survived because every existing line total was already a 2-decimal number, so adding them
gave the same answer with or without `round2`. It is a real mutant: binary floating point can
drift when line totals are added.

The action was to add one test to `tests/pricing.test.ts` in the `R2 subtotal` block:

```ts
test('adds line totals without floating point drift', () => {
  // 0.10 + 0.20 is 0.30000000000000004 in binary floating point, so the subtotal must be 0.30
  const tenPiastres = aCartItem({ unitPrice: 0.1, quantity: 1 });
  const twentyPiastres = aCartItem({ unitPrice: 0.2, quantity: 1 });
  expect(subtotal([tenPiastres, twentyPiastres])).toBe(0.3);
});
```

F14 was then re-seeded with the new test in place: 1 failed, 72 passed. The test named
`R2 subtotal > adds line totals without floating point drift` failed, so F14 is now killed.

## Mutation score

| | Faults seeded | Killed | Survived | Score |
|---|---|---|---|---|
| Before strengthening | 14 | 13 | 1 (F14) | 13 / 14 = 92.9% |
| After strengthening | 14 | 14 | 0 | 14 / 14 = 100% |

Categories covered: boundary change (F01, F02, F10), wrong operator or constant (F12, F13),
removed validation (F03, F04), wrong order of operations (F05), removed rounding (F06, F07,
F14), missing await (F09), changed config default (F08), and an in-place side effect (F11).
