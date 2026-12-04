import { describe, expect, it } from "vitest";
import { MAGAZINE_EXTRA, magazineOf, NO_UPGRADES, priceOf, UPGRADES } from "./upgrades.ts";
import { SEED_SHOOTER } from "./weapons.ts";

describe("the upgrades of the workshop", () => {
  it("gives the price of the next step, and none after the last step", () => {
    expect(priceOf("strength", NO_UPGRADES)).toBe(UPGRADES.strength.prices[0]);
    expect(
      priceOf("magazine", { ...NO_UPGRADES, magazine: UPGRADES.magazine.prices.length }),
    ).toBeNull();
  });

  it("makes the magazine larger, and it fills in the same time per round", () => {
    const spec = SEED_SHOOTER.magazine;
    expect(magazineOf(spec, NO_UPGRADES)).toEqual(spec);
    const larger = magazineOf(spec, { ...NO_UPGRADES, magazine: 1 });
    expect(larger.rounds).toBe(Math.round(spec.rounds * (1 + MAGAZINE_EXTRA)));
    expect(larger.refillSeconds / larger.rounds).toBeCloseTo(spec.refillSeconds / spec.rounds, 2);
  });
});
