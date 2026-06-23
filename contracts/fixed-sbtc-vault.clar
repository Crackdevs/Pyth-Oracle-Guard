;; fixed-sbtc-vault
;; Sample sBTC collateral vault that consumes a Pyth-style BTC/USD feed WITH the
;; consumer-side safety checks the unsafe variant omits: it rejects stale prices, rejects
;; non-positive prices, bounds the confidence interval, and scales the price by its reported
;; exponent before using it. It is the "after" half of the Oracle Guard demo.
;;
;; The public interface matches unsafe-sbtc-vault so a single test suite targets both.
;; All USD figures are 8-decimal fixed point (TARGET-DECIMALS).

(define-constant ERR-STALE (err u300))
(define-constant ERR-INVALID-PRICE (err u301))
(define-constant ERR-CONF-TOO-WIDE (err u302))
(define-constant ERR-BAD-EXPONENT (err u303))

(define-constant SATS-PER-BTC u100000000)     ;; 1 BTC = 1e8 sats (sBTC native unit)
(define-constant TARGET-DECIMALS 8)           ;; USD values are scaled to 8 decimals
(define-constant BPS-DENOM u10000)            ;; basis-point denominator (10000 = 100%)
(define-constant MIN-COLLATERAL-RATIO u15000) ;; required ratio: 150%
(define-constant MAX-AGE u3600)               ;; reject prices older than 1 hour
(define-constant MAX-CONF-BPS u100)           ;; reject confidence wider than 1% of price

;; Powers of ten (10^0 .. 10^18), indexed to scale a price by its exponent without an
;; exponentiation builtin. Any exponent outside this range is rejected as unsupported.
(define-constant POW10 (list
  u1 u10 u100 u1000 u10000 u100000 u1000000 u10000000 u100000000 u1000000000
  u10000000000 u100000000000 u1000000000000 u10000000000000 u100000000000000
  u1000000000000000 u10000000000000000 u100000000000000000 u1000000000000000000))

;; Current chain time, used as the freshness clock.
(define-private (current-time)
  (default-to u0 (get-stacks-block-info? time (- stacks-block-height u1))))

;; Convert a native-scale price to 8-decimal USD fixed point: value = price * 10^(expo + 8).
;; A positive shift multiplies; a negative shift divides; an out-of-range shift is rejected.
(define-private (scale-to-fixed8 (price-uint uint) (expo int))
  (let ((shift (+ expo TARGET-DECIMALS)))
    (if (>= shift 0)
        (match (element-at? POW10 (to-uint shift))
          factor (ok (* price-uint factor))
          ERR-BAD-EXPONENT)
        (match (element-at? POW10 (to-uint (- 0 shift)))
          factor (ok (/ price-uint factor))
          ERR-BAD-EXPONENT))))

;; Read the feed and apply every consumer-side check before returning a usable USD price.
(define-read-only (get-usd-price)
  (let ((feed (try! (contract-call? .mock-pyth get-price))))
    (let ((price (get price feed))
          (conf (get conf feed))
          (expo (get expo feed))
          (publish-time (get publish-time feed))
          (now (current-time)))
      (asserts! (>= now publish-time) ERR-STALE)
      (asserts! (<= (- now publish-time) MAX-AGE) ERR-STALE)
      (asserts! (> price 0) ERR-INVALID-PRICE)
      (let ((price-uint (to-uint price)))
        (asserts! (<= (/ (* conf BPS-DENOM) price-uint) MAX-CONF-BPS) ERR-CONF-TOO-WIDE)
        (scale-to-fixed8 price-uint expo)))))

;; USD value (8-decimal) of `sats` of sBTC collateral at the validated, scaled price.
(define-read-only (collateral-value-usd (sats uint))
  (match (get-usd-price)
    price (ok (/ (* sats price) SATS-PER-BTC))
    err-code (err err-code)))

;; Collateral ratio in basis points for `sats` collateral against `debt-usd` (8-decimal).
(define-read-only (collateral-ratio (sats uint) (debt-usd uint))
  (match (collateral-value-usd sats)
    value (ok (/ (* value BPS-DENOM) debt-usd))
    err-code (err err-code)))

;; Whether the position meets the minimum collateral ratio, judged on the validated price.
(define-read-only (is-healthy (sats uint) (debt-usd uint))
  (match (collateral-ratio sats debt-usd)
    ratio (ok (>= ratio MIN-COLLATERAL-RATIO))
    err-code (err err-code)))
