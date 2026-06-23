# Non-Goals

This project is a narrow, consumer-side oracle **test kit**. To keep the scope honest, it
deliberately does **not** do any of the following.

This project will not:

- build a new oracle;
- replace Pyth or any oracle provider;
- replace Clarinet — it runs *inside* a Clarinet/Vitest workflow;
- replace audits or formal verification;
- deploy a production DeFi protocol;
- launch a vault, stablecoin, lending market, or perps product;
- support DIA in the MVP;
- claim to guarantee oracle safety;
- depend on a hard-coded production Pyth contract address.

## Scope boundaries of the sample contracts

The sample vaults are intentionally minimal. They implement oracle validation and
collateral-ratio *calculation* only — there are **no** token transfers and **no**
deposit / borrow / liquidation state. The point is to isolate and test the oracle-consumer
checks, not to model a full lending market.

## What "safe" means here

"Fixed" means the sample vault rejects stale prices, rejects zero/invalid prices, scales by
the reported exponent, and bounds the confidence interval. It does **not** mean the contract
is audited or production-ready. Passing this kit is a starting point for safe oracle
consumption, not a guarantee.
