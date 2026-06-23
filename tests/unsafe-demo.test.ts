import { describe, expect, it } from "vitest";
import { Cl } from "@stacks/transactions";
import { loadFixture } from "./support/fixtures";
import { setPrice } from "./support/oracle";
import { getUsdPrice, isHealthy } from "./support/vault";

/**
 * A permanent, green record of *how* the unsafe vault is unsafe. Where the Oracle Guard
 * suite asserts the correct (safe) behaviour, these tests assert the unsafe vault's actual
 * (incorrect) behaviour, so `npm test` documents each flaw without going red. The red
 * contrast — the unsafe vault failing the safe expectations — is produced by
 * `npm run test:unsafe`.
 */

const UNSAFE = "unsafe-sbtc-vault";
const deployer = simnet.deployer;

describe("unsafe-sbtc-vault exhibits the oracle-consumer flaws", () => {
  it("accepts a stale price instead of rejecting it", () => {
    setPrice(loadFixture("stale"), deployer);
    expect(getUsdPrice(UNSAFE, deployer)).toBeOk(Cl.uint(6_500_000_000_000n));
  });

  it("accepts a zero price (returns 0) instead of rejecting it", () => {
    setPrice(loadFixture("zero"), deployer);
    expect(getUsdPrice(UNSAFE, deployer)).toBeOk(Cl.uint(0));
  });

  it("mis-scales a non -8 exponent by 100x ($650 instead of $65,000)", () => {
    setPrice(loadFixture("bad-exponent"), deployer);
    expect(getUsdPrice(UNSAFE, deployer)).toBeOk(Cl.uint(65_000_000_000n));
  });

  it("ignores an excessively wide confidence interval", () => {
    setPrice(loadFixture("high-confidence"), deployer);
    expect(getUsdPrice(UNSAFE, deployer)).toBeOk(Cl.uint(6_500_000_000_000n));
  });

  it("misjudges collateral health because of the mis-scaled price", () => {
    setPrice(loadFixture("bad-exponent"), deployer);
    expect(isHealthy(UNSAFE, 100_000_000n, 4_000_000_000_000n, deployer)).toBeOk(
      Cl.bool(false),
    );
  });
});
