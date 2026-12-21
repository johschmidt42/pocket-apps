import { expect, it } from "vitest";
import {
  MAGAZINE_EXTRA,
  magazineOf,
  NO_FREE_UPGRADES,
  NO_UPGRADES,
  UPGRADES,
  withFreeUpgrade,
} from "./upgrades.ts";
import { SEED_SHOOTER } from "./weapons.ts";

it("makes the magazine larger, and it fills in the same time per round", () => {
  const spec = SEED_SHOOTER.magazine;
  expect(magazineOf(spec, NO_UPGRADES)).toEqual(spec);
  const larger = magazineOf(spec, { ...NO_UPGRADES, magazine: 1 });
  expect(larger.rounds).toBe(Math.round(spec.rounds * (1 + MAGAZINE_EXTRA)));
  expect(larger.refillSeconds / larger.rounds).toBeCloseTo(spec.refillSeconds / spec.rounds, 2);
});

it("gives the free play the steps of the magazine and of the charges that the workshops sell, and no more", () => {
  expect(withFreeUpgrade(NO_FREE_UPGRADES, "magazine", 2)).toEqual({ magazine: 2, charges: 0 });
  expect(withFreeUpgrade(NO_FREE_UPGRADES, "charges", 9).charges).toBe(
    UPGRADES.charges.prices.length,
  );
  expect(withFreeUpgrade({ magazine: 3, charges: 1 }, "magazine", -1)).toEqual({
    magazine: 0,
    charges: 1,
  });
});
