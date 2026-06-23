import { runGuardSuite } from "./support/guard-suite";

/**
 * Primary entry point for the Oracle Guard suite. By default it targets the fixed vault and
 * passes; set GUARD_TARGET=unsafe-sbtc-vault (see `npm run test:unsafe`) to run the same
 * expectations against the unsafe vault and produce the demo's failing output.
 */
const target = process.env.GUARD_TARGET ?? "fixed-sbtc-vault";

runGuardSuite(target);
