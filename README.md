# CartGuard Pricing Test Suite

A cart pricing and discount engine for the fictional Nile Gadgets store, and a Vitest
component test suite that protects every requirement in the brief, proven by seeded faults.

Course 2 (Programming Foundations for QA Automation, TypeScript & Git), independent project.

- Engine: `src/`, TypeScript with strict mode, named exports only.
- Suite: `tests/`, Vitest, **73 passing test cases** across 5 files.
- Fault evidence: `fault-log.md`, 14 faults seeded one at a time, 13 killed before
  strengthening and 14 killed after.
- Requirements: `REQUIREMENTS.md`, R1 to R11 copied from the brief so the tests can cite them.

## Install and run

Node.js 20 or newer (the `engines` field in `package.json` enforces it). The suite was run on
v22.24.0. No manual steps, no network at test time.

```bash
npm install
npm test          # vitest run
npm run typecheck # tsc --noEmit
```

Expected output of `npm test`: `Test Files 5 passed (5)`, `Tests 73 passed (73)`, in about
1.2 seconds. `npm run typecheck` prints nothing and exits 0.

Run one file alone (every file passes on its own):

```bash
npx vitest run tests/pricing.test.ts
```

The tests never touch the network, the real clock or random data, so two runs give identical
results. Configuration comes from `process.env`; `.env.example` shows the two variables, and
no real `.env` file is needed or committed.

## What is in here

| Path | Responsibility |
|------|----------------|
| `src/types.ts` | `CartItem`, `Coupon`, `PricingConfig`, `OrderBreakdown` |
| `src/pricing.ts` | `round2`, `lineTotal` (R1), `subtotal` (R2), `tierDiscountPercent` (R3) |
| `src/coupons.ts` | the coupon catalog, `findCoupon` and `applyCoupon` (R4, R5) |
| `src/config.ts` | `readPricingConfig`, read from the environment on every call (R9) |
| `src/order.ts` | `shippingFee` (R7), `calculateOrder` (R6, R8), `fetchCoupon` and `priceOrder` (R10) |
| `tests/builders.ts` | `aCartItem`, `aMouse`, `aKeyboard`, `theWorkedExampleCart` |
| `tests/pricing.test.ts` | R1, R2, R3 and `round2` |
| `tests/coupons.test.ts` | R4 and R5 |
| `tests/order.test.ts` | R6, R7, R8 and R11 |
| `tests/config.test.ts` | R9 |
| `tests/async.test.ts` | R10 |
| `package.json` | `test` and `typecheck` scripts, dev dependencies, and the `engines` field that declares Node.js 20 or newer |

## Requirement to test traceability

| Requirement | Test file and cases |
|-------------|---------------------|
| R1 line total and validation | `tests/pricing.test.ts` - multiplies unit price by quantity; keeps the result at 2 decimals; rounds a third decimal up; accepts a quantity of exactly 1; accepts a unit price of exactly 0; rejects a quantity that is zero / a fraction / negative (3 rows); rejects a unit price that is negative / not a number / infinite (3 rows); names the sku, the rule and the value (2 cases) |
| R2 subtotal | `tests/pricing.test.ts` - empty cart is 0; a single line is its own line total; adds every line total; adds line totals without floating point drift; rounds the total to 2 decimals after adding |
| R3 tier discount | `tests/pricing.test.ts` - 6-row `test.each` table on 0, 499.99, 500, 999.99, 1000 and 1500; tiers never add together |
| R4 coupons | `tests/coupons.test.ts` - finds SAVE10; trims the code; ignores letter case; SAVE20 carries the 800 minimum; FLAT50 is 50 EGP off; unknown code throws with the required message (2 cases); SAVE10 on the remaining amount; SAVE20 on the remaining amount; SAVE20 allowed at exactly 800; SAVE20 below 800 throws naming the coupon, the minimum and the subtotal; FLAT50; FLAT50 capped; discount never larger than the amount |
| R5 order of discounts | `tests/coupons.test.ts` (percent and flat coupons taken from the amount after the tier) and `tests/order.test.ts` - the coupon is taken after the tier, not before |
| R6 VAT | `tests/order.test.ts` - VAT is 14 percent of the discounted amount; shipping is not taxed |
| R7 shipping | `tests/order.test.ts` - 5-row `test.each` table on 450, 500, 499.99, an empty cart and 1200; shipping is not taxed |
| R8 order breakdown | `tests/order.test.ts` - the worked example breaks down exactly (total 959.31); a subtotal of exactly 500 gives a total of 563; an empty cart returns 0 for every field; the tier discount is an amount not a percentage; no coupon leaves 0 |
| R9 configuration | `tests/config.test.ts` - defaults; empty strings use the defaults; reads the environment on every call; valid overrides; accepts 1 and 0; rejects a non-number, a value above 1 and a negative value for `VAT_RATE`; rejects a non-number and a negative value for `FREE_SHIPPING_THRESHOLD` |
| R10 async pricing | `tests/async.test.ts` - `fetchCoupon` resolves; `fetchCoupon` rejects with the R4 message; `priceOrder` matches `calculateOrder` with and without a coupon; `priceOrder` rejects for an unknown code; `priceOrder` rejects for SAVE20 below its minimum |
| R11 no side effects | `tests/order.test.ts` - does not change the items array or the item objects; does not reorder the items array; does not change the coupon object |

Every expected value in the suite is derived by hand from the requirement and the working is in
a comment above the assertion. The worked example from the brief (Mouse 250 x 2 and Keyboard
600 x 1 with SAVE10) is tested as one object: subtotal 1100, tier 165, remaining 935, SAVE10
93.50, discounted 841.50, VAT 117.81, shipping 0, total **959.31**.

## Fault log summary

`fault-log.md` records 14 faults, seeded one at a time and reverted after each run. 13 were
killed on the first pass; F14 (removing `round2` from `subtotal`) survived because every line
total was already rounded, and was killed by adding the floating-point-drift test.

| | Faults | Killed | Survived | Score |
|---|---|---|---|---|
| Before strengthening | 14 | 13 | 1 | 92.9% |
| After strengthening | 14 | 14 | 0 | 100% |

Categories: boundary change, wrong operator or constant, removed validation, wrong order of
operations, removed rounding, missing await, changed config default, and an in-place side
effect.

## Pull requests

All work after the setup commit landed through four pull requests from named branches, each
with a What / Why / How tested description:

| PR | Branch | What it carries |
|----|--------|-----------------|
| [#1](https://github.com/KarimNasser11/nile-cart-pricing-tests/pull/1) | `feature/pricing-engine` | the engine in `src/` for R1 to R11 |
| [#2](https://github.com/KarimNasser11/nile-cart-pricing-tests/pull/2) | `test/core-suite` | builders and the 73-case suite |
| [#3](https://github.com/KarimNasser11/nile-cart-pricing-tests/pull/3) | `test/fault-seeding` | the fault log and the test that killed the survivor |
| [#4](https://github.com/KarimNasser11/nile-cart-pricing-tests/pull/4) | `docs/readme-and-ai-verification` | this README, the AI-use statement and the review round |

The review on these pull requests was a **self-review**: no classmate or mentor was available,
so the review comments are my own, added on the Files changed tab and then resolved with a
follow-up commit on the same branch.

## How AI was used, and what I corrected

I used an AI assistant for two things: drafting part of the test suite from the requirements,
and explaining one failing assertion. I gave it the requirement text and the code, used only
fake product data, and asked it not to change the tests to fit the code.

What the AI got wrong and how I fixed it:

- Its first draft of the shipping test expected **free shipping at a subtotal of exactly 500**.
  That reads R7 against the subtotal instead of the amount after discounts. Acceptance
  criterion 5 in the brief (a subtotal of exactly 500 gives a total of 563) only works when the
  discounted amount is 450 and shipping is 50. I rewrote the case as
  `shippingFee(450, 1, 500) === 50`, and the 563 total is asserted in `order.test.ts`.
- Its draft used `expect(value).toBeDefined()` on the coupon discount, which passes for any
  number including 0. I replaced it with the exact hand-derived amount 93.50.
- Its draft of the R3 table had 500 and 1000 only. I added 499.99 and 999.99 so both sides of
  each boundary are covered.

Fault check of the AI-written tests: every test the AI drafted was run against a seeded fault
before it was trusted. `shippingFee` with `>=` changed to `>` (F10) and the tier boundary
changes (F01, F02) are the faults that prove those tests can fail.

## Known limitations

- The engine implements the brief, not a real storefront: no persistence, no currency
  handling beyond EGP, and no concurrency concerns.
- The coupon catalog is a fixed list of three codes in `src/coupons.ts`; a real catalog would
  be a service, which is why `fetchCoupon` simulates a 50 ms lookup.
- `readPricingConfig` validates numbers but does not round the VAT rate or the threshold.
- The suite checks the engine's behaviour, not its performance; there is no benchmark and no
  coverage threshold.
