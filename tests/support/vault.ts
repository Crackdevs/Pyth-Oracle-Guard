import { Cl, type ClarityValue } from "@stacks/transactions";

/**
 * Thin wrappers around the shared vault interface (`get-usd-price`, `collateral-value-usd`,
 * `collateral-ratio`, `is-healthy`). Every call is parameterized by `target` so the same
 * Oracle Guard expectations can run against either the unsafe or the fixed vault.
 */
export function getUsdPrice(target: string, sender: string): ClarityValue {
  return simnet.callReadOnlyFn(target, "get-usd-price", [], sender).result;
}

export function collateralValueUsd(target: string, sats: bigint, sender: string): ClarityValue {
  return simnet.callReadOnlyFn(target, "collateral-value-usd", [Cl.uint(sats)], sender).result;
}

export function isHealthy(
  target: string,
  sats: bigint,
  debtUsd: bigint,
  sender: string,
): ClarityValue {
  return simnet.callReadOnlyFn(
    target,
    "is-healthy",
    [Cl.uint(sats), Cl.uint(debtUsd)],
    sender,
  ).result;
}
