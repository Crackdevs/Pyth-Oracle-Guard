import { Cl, cvToValue } from "@stacks/transactions";
import type { PriceFixture } from "./fixtures";

export const MOCK_PYTH = "mock-pyth";

/** Chain time the consumer contracts read, used to compose fresh/stale snapshots. */
export function getCurrentTime(sender: string): bigint {
  const { result } = simnet.callReadOnlyFn(MOCK_PYTH, "get-current-time", [], sender);
  return BigInt(cvToValue(result));
}

/**
 * Publish a fixture into the mock oracle, dating it `ageSeconds` before the current chain
 * time so freshness scenarios are deterministic. Returns the absolute `publish-time` that
 * was stored, so tests can assert against it.
 */
export function setPrice(fixture: PriceFixture, sender: string): bigint {
  const publishTime = getCurrentTime(sender) - BigInt(fixture.ageSeconds);
  simnet.callPublicFn(
    MOCK_PYTH,
    "set-price",
    [Cl.int(fixture.price), Cl.uint(fixture.conf), Cl.int(fixture.expo), Cl.uint(publishTime)],
    sender,
  );
  return publishTime;
}
