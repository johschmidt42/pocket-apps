import { describe, expect, it } from "vitest";
import {
  BARREL_FORK,
  DRUM_FORK,
  FORKS,
  forkOf,
  NO_FORKS,
  stepAt,
  STONE_FORK,
  WAY_STEP_PRICES,
  WAY_STEPS,
  wayAt,
  withWay,
} from "./forks.ts";
import { SEED_SHOOTER } from "./weapons.ts";

describe("the forks of the Kernspucker", () => {
  it("has the fork of the stones first: piercing or splitting stones", () => {
    expect(FORKS).toEqual([STONE_FORK, BARREL_FORK, DRUM_FORK]);
    expect(STONE_FORK).toEqual({ part: "core", ways: ["pierce", "split"] });
    expect(forkOf("split")).toBe(STONE_FORK);
    expect(forkOf("long")).toBe(BARREL_FORK);
    expect(forkOf("refill")).toBe(DRUM_FORK);
  });

  it("knows the way that Seven uses at a fork: a new way replaces the way of its part", () => {
    expect(wayAt(NO_FORKS, STONE_FORK)).toBeNull();
    const pierce = withWay(NO_FORKS, "pierce");
    expect(pierce).toEqual({ ...NO_FORKS, core: "pierce" });
    expect(wayAt(pierce, STONE_FORK)).toBe("pierce");
    const two = withWay(pierce, "long");
    expect(two).toEqual({ ...NO_FORKS, core: "pierce", barrel: "long" });
    expect(withWay(two, "split")).toEqual({ ...NO_FORKS, core: "split", barrel: "long" });
    // A core of another fork (a prototype of the address) is no way of this fork.
    expect(wayAt({ ...NO_FORKS, core: "chili" }, STONE_FORK)).toBeNull();
  });

  it("knows the step of the way that Seven uses", () => {
    expect(stepAt(NO_FORKS, {}, STONE_FORK)).toBe(1);
    const split = withWay(NO_FORKS, "split");
    expect(stepAt(split, { pierce: 3, split: 2 }, STONE_FORK)).toBe(2);
    expect(stepAt(split, {}, STONE_FORK)).toBe(1);
  });

  it("has a value for each step of each way, and a price for each step after the first one", () => {
    const { pierceThrough, pierceDamage, split, barrels, drums } = SEED_SHOOTER;
    for (const values of [
      pierceThrough,
      pierceDamage,
      split.count,
      barrels.double.damage,
      barrels.long.damage,
      drums.refill.damage,
      drums.finale.blasts,
    ]) {
      expect(values).toHaveLength(WAY_STEPS);
      expect([...values].sort((a, b) => a - b)).toEqual(values);
    }
    expect(WAY_STEP_PRICES).toHaveLength(WAY_STEPS - 1);
  });
});
