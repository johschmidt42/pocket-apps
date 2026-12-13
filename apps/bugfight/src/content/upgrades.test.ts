import { expect, it } from "vitest";
import { MAGAZINE_EXTRA, magazineOf, NO_UPGRADES } from "./upgrades.ts";
import { SEED_SHOOTER } from "./weapons.ts";

it("makes the magazine larger, and it fills in the same time per round", () => {
  const spec = SEED_SHOOTER.magazine;
  expect(magazineOf(spec, NO_UPGRADES)).toEqual(spec);
  const larger = magazineOf(spec, { ...NO_UPGRADES, magazine: 1 });
  expect(larger.rounds).toBe(Math.round(spec.rounds * (1 + MAGAZINE_EXTRA)));
  expect(larger.refillSeconds / larger.rounds).toBeCloseTo(spec.refillSeconds / spec.rounds, 2);
});
