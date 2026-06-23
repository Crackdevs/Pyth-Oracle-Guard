;; mock-pyth
;; Test-only, Pyth-style BTC/USD price store used to exercise oracle-consumer logic.
;;
;; It reproduces the consumer-facing read shape of a Pyth price feed on Stacks so that
;; vault contracts can be driven against controlled price scenarios (stale, zero,
;; mis-scaled, wide-confidence). It is a test fixture: `set-price` is intentionally
;; unauthenticated so tests can publish arbitrary snapshots, and it is not intended for
;; any production deployment.

(define-constant ERR-NO-PRICE (err u100))

;; Whether a price has been published yet. A real reader returns an error when the feed
;; has never been populated; this flag lets the mock mirror that behaviour.
(define-data-var initialized bool false)

;; Latest BTC/USD snapshot, modeled on the Pyth price object. `price` and `conf` are in the
;; feed's native integer scale; the real value is `price * 10^expo`. `publish-time` is a
;; Unix timestamp in seconds.
(define-data-var last-price int 0)
(define-data-var last-conf uint u0)
(define-data-var last-expo int 0)
(define-data-var last-publish-time uint u0)

;; Publish a price snapshot. Test-only entry point; inputs are stored verbatim by design so
;; tests can publish arbitrary scenarios, hence the explicit allowance below.
;; #[allow(unchecked_data)]
(define-public (set-price (price int) (conf uint) (expo int) (publish-time uint))
  (begin
    (var-set last-price price)
    (var-set last-conf conf)
    (var-set last-expo expo)
    (var-set last-publish-time publish-time)
    (var-set initialized true)
    (ok true)))

;; Read the latest price, mirroring a reader that errors when no price is available.
(define-read-only (get-price)
  (if (var-get initialized)
      (ok {
        price: (var-get last-price),
        conf: (var-get last-conf),
        expo: (var-get last-expo),
        publish-time: (var-get last-publish-time)
      })
      ERR-NO-PRICE))

;; Current chain time as seen by consumers. Exposed so tests can compose fresh or stale
;; snapshots relative to the same clock the vaults read.
(define-read-only (get-current-time)
  (default-to u0 (get-stacks-block-info? time (- stacks-block-height u1))))
