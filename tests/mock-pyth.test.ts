import { describe, expect, it } from "vitest";
import { Cl } from "@stacks/transactions";
import { loadFixture } from "./support/fixtures";
import { MOCK_PYTH, setPrice } from "./support/oracle";

const deployer = simnet.deployer;

describe("mock-pyth price store", () => {
  it("returns an error before any price is published", () => {
    const { result } = simnet.callReadOnlyFn(MOCK_PYTH, "get-price", [], deployer);
    expect(result).toBeErr(Cl.uint(100));
  });

  it("round-trips a published snapshot through set-price / get-price", () => {
    const fixture = loadFixture("valid");
    const publishTime = setPrice(fixture, deployer);

    const { result } = simnet.callReadOnlyFn(MOCK_PYTH, "get-price", [], deployer);
    expect(result).toBeOk(
      Cl.tuple({
        price: Cl.int(fixture.price),
        conf: Cl.uint(fixture.conf),
        expo: Cl.int(fixture.expo),
        "publish-time": Cl.uint(publishTime),
      }),
    );
  });

  it("exposes an advancing chain clock", () => {
    const before = simnet.callReadOnlyFn(MOCK_PYTH, "get-current-time", [], deployer);
    simnet.mineEmptyBlocks(5);
    const after = simnet.callReadOnlyFn(MOCK_PYTH, "get-current-time", [], deployer);
    expect(after.result).not.toStrictEqual(before.result);
  });
});
