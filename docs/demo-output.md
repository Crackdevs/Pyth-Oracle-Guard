# Demo Output — unsafe → fail, fixed → pass

This is the captured Oracle Guard output for both vaults. The same suite
(`tests/oracle-guard.test.ts`, backed by `tests/support/guard-suite.ts`) runs against each
contract; only the target changes.

Reproduce locally:

```bash
npm install
npm test            # default target: fixed-sbtc-vault  -> all pass
npm run test:unsafe # target: unsafe-sbtc-vault          -> oracle checks fail
```

---

## Before — `unsafe-sbtc-vault` fails the Oracle Guard suite

```
$ npm run test:unsafe

 ✓ Oracle Guard — unsafe-sbtc-vault > accepts a fresh, valid price
 × Oracle Guard — unsafe-sbtc-vault > rejects a stale price
 × Oracle Guard — unsafe-sbtc-vault > rejects a zero / non-positive price
 × Oracle Guard — unsafe-sbtc-vault > scales the price by its reported exponent
 × Oracle Guard — unsafe-sbtc-vault > rejects a price with an excessively wide confidence interval
 × Oracle Guard — unsafe-sbtc-vault > collateral health reflects the correctly-scaled price

 Test Files  1 failed (1)
      Tests  5 failed | 1 passed (6)
```

What each failure proves:

| Failing check | Unsafe behaviour observed |
| --- | --- |
| rejects a stale price | returned `(ok u6500000000000)` for a 24h-old price instead of erroring |
| rejects a zero / non-positive price | returned `(ok u0)` instead of erroring |
| scales the price by its reported exponent | returned `(ok u65000000000)` (≈ $650) for an expo `-6` feed worth ≈ $65,000 — a 100x mis-scale |
| rejects wide confidence | returned `ResponseOk` for a price whose confidence is 10% of value |
| collateral health reflects the scaled price | reported `(ok false)` (unhealthy) for a position that is healthy at the correct price |

---

## After — `fixed-sbtc-vault` passes the Oracle Guard suite

```
$ npm test

 ✓ Oracle Guard — fixed-sbtc-vault > accepts a fresh, valid price
 ✓ Oracle Guard — fixed-sbtc-vault > rejects a stale price
 ✓ Oracle Guard — fixed-sbtc-vault > rejects a zero / non-positive price
 ✓ Oracle Guard — fixed-sbtc-vault > scales the price by its reported exponent
 ✓ Oracle Guard — fixed-sbtc-vault > rejects a price with an excessively wide confidence interval
 ✓ Oracle Guard — fixed-sbtc-vault > collateral health reflects the correctly-scaled price

 Test Files  1 passed (1)
      Tests  6 passed (6)
```

The full default `npm test` run (mock-oracle round-trip + documented unsafe flaws + the
fixed-vault guard suite) reports **14 passed**.

| Guard check | Fixed-vault error / result |
| --- | --- |
| stale price | `(err u300)` `ERR-STALE` |
| zero / non-positive price | `(err u301)` `ERR-INVALID-PRICE` |
| wide confidence | `(err u302)` `ERR-CONF-TOO-WIDE` |
| exponent scaling | `(ok u6500000000000)` — correctly scaled to ≈ $65,000 (8-decimal USD) |
| collateral health | `(ok true)` — healthy at the correctly-scaled price |
