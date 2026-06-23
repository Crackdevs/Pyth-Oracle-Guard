import { describe, expect, it } from "vitest";
import { Cl } from "@stacks/transactions";
import { loadFixture } from "./fixtures";
import { setPrice } from "./oracle";
import { getUsdPrice, isHealthy } from "./vault";

/**
 * The reusable Oracle Guard expectations: what a correct consumer of a Pyth-style BTC/USD
 * feed must do. The suite is parameterized by `target` so it can be pointed at any contract
 * implementing the shared vault interface. Against `fixed-sbtc-vault` every case passes;
 * against `unsafe-sbtc-vault` the unchecked cases fail, which is the demo's "before" output.
 *
 * Error codes match fixed-sbtc-vault (u300 stale, u301 invalid, u302 confidence). A builder
 * adapting this suite to their own contract changes these to their contract's codes.
 */

// Both healthy fixtures resolve to $65,000, i.e. 6_500_000_000_000 in 8-decimal USD.
const BTC_USD_FIXED8 = 6_500_000_000_000n;
// Position used for the collateral-ratio case: 1 BTC against $40,000 debt (8-decimal USD).
const ONE_BTC_SATS = 100_000_000n;
const DEBT_40K_USD_FIXED8 = 4_000_000_000_000n;

export function runGuardSuite(target: string): void {
  const deployer = simnet.deployer;

  describe(`Oracle Guard — ${target}`, () => {
    it("accepts a fresh, valid price", () => {
      setPrice(loadFixture("valid"), deployer);
      expect(getUsdPrice(target, deployer)).toBeOk(Cl.uint(BTC_USD_FIXED8));
    });

    it("rejects a stale price", () => {
      setPrice(loadFixture("stale"), deployer);
      expect(getUsdPrice(target, deployer)).toBeErr(Cl.uint(300));
    });

    it("rejects a zero / non-positive price", () => {
      setPrice(loadFixture("zero"), deployer);
      expect(getUsdPrice(target, deployer)).toBeErr(Cl.uint(301));
    });

    it("scales the price by its reported exponent", () => {
      setPrice(loadFixture("bad-exponent"), deployer);
      expect(getUsdPrice(target, deployer)).toBeOk(Cl.uint(BTC_USD_FIXED8));
    });

    it("rejects a price with an excessively wide confidence interval", () => {
      setPrice(loadFixture("high-confidence"), deployer);
      expect(getUsdPrice(target, deployer)).toBeErr(Cl.uint(302));
    });

    it("collateral health reflects the correctly-scaled price", () => {
      setPrice(loadFixture("bad-exponent"), deployer);
      expect(isHealthy(target, ONE_BTC_SATS, DEBT_40K_USD_FIXED8, deployer)).toBeOk(
        Cl.bool(true),
      );
    });
  });
}
