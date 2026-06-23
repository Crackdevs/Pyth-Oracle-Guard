import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "fixtures");

/**
 * A Pyth-style BTC/USD price snapshot. `price` and `conf` are kept as decimal strings so
 * large feed integers survive JSON parsing without floating-point rounding. `ageSeconds`
 * is the freshness knob: how many seconds before "now" the snapshot was published, applied
 * when the price is injected into the mock oracle.
 */
export interface PriceFixture {
  note: string;
  price: string;
  conf: string;
  expo: number;
  ageSeconds: number;
}

export type FixtureName =
  | "valid"
  | "stale"
  | "zero"
  | "bad-exponent"
  | "high-confidence";

export function loadFixture(name: FixtureName): PriceFixture {
  const raw = readFileSync(join(FIXTURES_DIR, `btc-usd.${name}.json`), "utf-8");
  return JSON.parse(raw) as PriceFixture;
}
