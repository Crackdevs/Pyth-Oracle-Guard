# Demo Script / Storyboard

A short storyboard for recording the demo GIF or video (the recording itself is a
maintainer task). The captured terminal output it should match is in
[demo-output.md](demo-output.md).

Suggested media location: `docs/media/oracle-guard-demo.gif` — link it from the README once
recorded.

## Recording steps (≈ 60–90 seconds)

1. **Setup (silent):** `npm install` (or start with deps already installed).
2. **Show the problem.** Run `npm run test:unsafe`. Highlight the result:
   `Tests 5 failed | 1 passed`. Briefly point at two failures, e.g. "rejects a stale price"
   and "scales the price by its reported exponent" (the 100x mis-scale).
3. **Show the contracts (optional).** Flash `contracts/unsafe-sbtc-vault.clar` —
   `get-usd-price` returns the raw price, no checks — next to
   `contracts/fixed-sbtc-vault.clar` — staleness, positivity, confidence, and exponent
   scaling.
4. **Show the fix.** Run `npm test`. Highlight `Tests 14 passed`, and that the same six
   Oracle Guard checks now pass against `fixed-sbtc-vault`.
5. **Close.** One line: "Consumer-side oracle checks, tested locally in Clarinet/Vitest."

## On-screen captions (optional)

- "Unsafe vault consumes mocked BTC/USD data → Oracle Guard tests fail."
- "Fixed vault adds freshness, scaling, confidence, and invalid-price handling → tests pass."
