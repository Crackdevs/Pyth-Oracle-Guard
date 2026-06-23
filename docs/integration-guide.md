# Integration Guide

How to adapt this kit to your own oracle-consuming Stacks contract. There are two things to
swap: the **price source** and the **contract under test**.

## 1. Swap the price source

In the MVP the vaults read the mock oracle directly:

```clarity
(contract-call? .mock-pyth get-price)
```

`mock-pyth` returns `(response { price: int, conf: uint, expo: int, publish-time: uint } uint)`,
modeled on a Pyth price object. To consume a real Pyth-on-Stacks feed instead, point the
call at the real reader and map its return shape onto the same fields. Two common patterns:

- **Direct call** — replace `.mock-pyth` with the deployed price-reader contract and adapt
  the field names in `get-usd-price`.
- **Trait parameter** — define a price-reader trait and pass the oracle principal in, so the
  same vault works against the mock in tests and the real feed in production.

> Confirm the real reader's function name and return type against current Pyth-on-Stacks
> docs before wiring it up; this kit intentionally does not hard-code a production address.

Keep the mock for tests — it is what lets you drive stale / zero / mis-scaled / wide-confidence
scenarios deterministically.

## 2. Reuse the Oracle Guard suite against your contract

The expectations live in `tests/support/guard-suite.ts` and are parameterized by a target
contract name. Your contract needs the shared read-only interface:

| Function | Type |
| --- | --- |
| `get-usd-price` | `(response uint uint)` — validated, exponent-scaled USD (8-decimal) |
| `collateral-value-usd (sats uint)` | `(response uint uint)` |
| `collateral-ratio (sats uint) (debt-usd uint)` | `(response uint uint)` — basis points |
| `is-healthy (sats uint) (debt-usd uint)` | `(response bool uint)` |

Then:

1. Add your contract to `Clarinet.toml`.
2. Run the suite against it: `GUARD_TARGET=your-contract npx vitest run tests/oracle-guard.test.ts`.
3. Align the error codes — the suite asserts `u300` (stale), `u301` (invalid), `u302`
   (confidence). Change these to your contract's codes, or assert on the response *kind*
   (`ResponseErr`) if you only care that it rejects.

If your contract exposes a different interface, copy `guard-suite.ts` and adjust the calls;
the fixtures and the `setPrice` helper are reusable as-is.

## 3. Fixtures

Each `fixtures/btc-usd.*.json` is a Pyth-shaped snapshot:

```json
{ "note": "...", "price": "6500000000000", "conf": "3000000000", "expo": -8, "ageSeconds": 0 }
```

- `price` / `conf` are decimal **strings** (preserve large-integer precision).
- `expo` is the power-of-ten exponent; real value = `price * 10^expo`.
- `ageSeconds` is how old the snapshot is when published; the helper sets
  `publish-time = now - ageSeconds`, so freshness is deterministic regardless of when you run.

Add a scenario by dropping in a new fixture and a case in your copy of the suite.

## 4. The freshness clock

The fixed vault reads "now" from `(get-stacks-block-info? time (- stacks-block-height u1))`,
which advances as blocks are mined in the Clarinet simnet. Verify the appropriate clock and
`MAX-AGE` for your deployment target before relying on the staleness check in production.
