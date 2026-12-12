import { describe, expect, it } from "vitest";
import { canBuy, MAGAZINE_EXTRA, magazineOf, NO_UPGRADES, priceOf, UPGRADES } from "./upgrades.ts";
import { SEED_SHOOTER } from "./weapons.ts";

/** The steps that a workshop sells. */
const ONE = { strength: 1, magazine: 1 };
const TWO = { strength: 2, magazine: 1 };

describe("the upgrades of the workshop", () => {
  it("gives the price of the next step, and none after the last step", () => {
    const all = UPGRADES.magazine.prices.length;
    expect(priceOf("strength", NO_UPGRADES, ONE)).toBe(UPGRADES.strength.prices[0]);
    expect(
      priceOf("magazine", { ...NO_UPGRADES, magazine: all }, { strength: 1, magazine: all + 1 }),
    ).toBeNull();
  });

  it("sells in a workshop only the steps up to its highest step", () => {
    const one = { ...NO_UPGRADES, strength: 1 };
    expect(priceOf("strength", one, ONE)).toBeNull();
    expect(priceOf("strength", one, TWO)).toBe(UPGRADES.strength.prices[1]);
    expect(canBuy("strength", one, 1000, ONE)).toBe(false);
    expect(canBuy("strength", one, 1000, TWO)).toBe(true);
    expect(canBuy("strength", one, 0, TWO)).toBe(false);
  });

  it("makes the magazine larger, and it fills in the same time per round", () => {
    const spec = SEED_SHOOTER.magazine;
    expect(magazineOf(spec, NO_UPGRADES)).toEqual(spec);
    const larger = magazineOf(spec, { ...NO_UPGRADES, magazine: 1 });
    expect(larger.rounds).toBe(Math.round(spec.rounds * (1 + MAGAZINE_EXTRA)));
    expect(larger.refillSeconds / larger.rounds).toBeCloseTo(spec.refillSeconds / spec.rounds, 2);
  });
});
