;; unsafe-sbtc-vault
;; Sample sBTC collateral vault that consumes a Pyth-style BTC/USD feed WITHOUT the
;; consumer-side safety checks. It is deliberately incorrect: it ignores price staleness,
;; sign/zero validity, the reported exponent, and the confidence interval. It is the
;; "before" half of the Oracle Guard demo and must never be used as a template for real
;; collateral logic.
;;
;; The public interface matches fixed-sbtc-vault so a single test suite targets both.

(define-constant SATS-PER-BTC u100000000)     ;; 1 BTC = 1e8 sats (sBTC native unit)
(define-constant BPS-DENOM u10000)            ;; basis-point denominator (10000 = 100%)
(define-constant MIN-COLLATERAL-RATIO u15000) ;; required ratio: 150%

;; Reads the feed and assumes it always reports with exponent -8, returning the raw price
;; integer as an 8-decimal USD value. This silently mis-scales any feed that uses a
;; different exponent, and performs no staleness, sign, or confidence checks.
(define-read-only (get-usd-price)
  (match (contract-call? .mock-pyth get-price)
    feed (ok (to-uint (get price feed)))
    err-code (err err-code)))

;; USD value (8-decimal) of `sats` of sBTC collateral at the current (unchecked) price.
(define-read-only (collateral-value-usd (sats uint))
  (match (get-usd-price)
    price (ok (/ (* sats price) SATS-PER-BTC))
    err-code (err err-code)))

;; Collateral ratio in basis points for `sats` collateral against `debt-usd` (8-decimal).
(define-read-only (collateral-ratio (sats uint) (debt-usd uint))
  (match (collateral-value-usd sats)
    value (ok (/ (* value BPS-DENOM) debt-usd))
    err-code (err err-code)))

;; Whether the position meets the minimum collateral ratio, judged on the unchecked price.
(define-read-only (is-healthy (sats uint) (debt-usd uint))
  (match (collateral-ratio sats debt-usd)
    ratio (ok (>= ratio MIN-COLLATERAL-RATIO))
    err-code (err err-code)))
