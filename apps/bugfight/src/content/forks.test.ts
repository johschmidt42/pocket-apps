import { describe, expect, it } from "vitest";
import {
  BARREL_FORK,
  COATING_FORK,
  DRUM_FORK,
  FORKS,
  forkOf,
  NO_FORKS,
  isWayOfPart,
  passed,
  stepOf,
  STONE_FORK,
  WAY_STEP_PRICES,
  WAY_STEPS,
  wayAt,
  wayOfPart,
  withWay,
} from "./forks.ts";
import { SEED_SHOOTER } from "./weapons.ts";

describe("the forks of the Kernspucker", () => {
  it("has the fork of the stones first: piercing or splitting stones", () => {
    expect(FORKS).toEqual([STONE_FORK, BARREL_FORK, DRUM_FORK, COATING_FORK]);
    expect(STONE_FORK).toEqual({ id: "stones", part: "core", ways: ["pierce", "split"] });
    expect(forkOf("split")).toBe(STONE_FORK);
    expect(forkOf("long")).toBe(BARREL_FORK);
    expect(forkOf("refill")).toBe(DRUM_FORK);
    expect(forkOf("chili")).toBe(COATING_FORK);
    // The user sees the forks by their names: two of them are forks of the stones.
    expect(new Set(FORKS.map(({ id }) => id)).size).toBe(FORKS.length);
    expect(FORKS.filter(({ part }) => part === "core")).toEqual([STONE_FORK, COATING_FORK]);
    expect(["pierce", "resin", "long", "silk"].map((item) => isWayOfPart(item, "core"))).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it("knows the way that Seven uses at a fork: a new way replaces the way of its part", () => {
    expect(wayAt(NO_FORKS, STONE_FORK)).toBeNull();
    const pierce = withWay(NO_FORKS, "pierce");
    expect(pierce).toEqual({ ...NO_FORKS, core: "pierce" });
    expect(wayAt(pierce, STONE_FORK)).toBe("pierce");
    const two = withWay(pierce, "long");
    expect(two).toEqual({ ...NO_FORKS, core: "pierce", barrel: "long" });
    expect(withWay(two, "split")).toEqual({ ...NO_FORKS, core: "split", barrel: "long" });
  });

  it("knows the second fork of the stones: its way replaces the first one, and that fork stays passed", () => {
    const pierce = withWay(NO_FORKS, "pierce");
    const own = { pierce: 3 };
    expect(passed(own, STONE_FORK)).toBe(true);
    expect(passed(own, COATING_FORK)).toBe(false);
    const chili = withWay(pierce, "chili");
    expect(chili).toEqual({ ...NO_FORKS, core: "chili" });
    expect(wayAt(chili, STONE_FORK)).toBeNull();
    expect(wayAt(chili, COATING_FORK)).toBe("chili");
    expect(wayOfPart(chili, "core")).toBe("chili");
    expect(wayOfPart(chili, "drum")).toBeNull();
    // He goes back to his piercing stones: the second fork stays passed too.
    const both = { pierce: 3, chili: 1 };
    const back = withWay(chili, "pierce");
    expect(wayAt(back, COATING_FORK)).toBeNull();
    expect(passed(both, COATING_FORK)).toBe(true);
  });

  it("knows the step of the way that Seven uses", () => {
    expect(stepOf(NO_FORKS, {}, "core")).toBe(1);
    const split = withWay(NO_FORKS, "split");
    expect(stepOf(split, { pierce: 3, split: 2 }, "core")).toBe(2);
    expect(stepOf(split, {}, "core")).toBe(1);
    // The step of the stones is the one of the way that he uses, of whichever fork.
    const ways = { pierce: 3, chili: 1, resin: 2 };
    expect(stepOf(withWay(split, "chili"), ways, "core")).toBe(1);
    expect(stepOf(withWay(split, "resin"), ways, "core")).toBe(2);
    expect(stepOf(withWay(split, "pierce"), ways, "core")).toBe(3);
  });

  it("has a value for each step of each way, and a price for each step after the first one", () => {
    const { pierceThrough, pierceDamage, split, barrels, drums, chili, resin } = SEED_SHOOTER;
    for (const values of [
      pierceThrough,
      pierceDamage,
      split.count,
      barrels.double.damage,
      barrels.long.damage,
      drums.refill.damage,
      drums.finale.blasts,
      chili.burn,
      chili.jumps,
      resin.splash,
      resin.more,
    ]) {
      expect(values).toHaveLength(WAY_STEPS);
      expect([...values].sort((a, b) => a - b)).toEqual(values);
    }
    expect(WAY_STEP_PRICES).toHaveLength(WAY_STEPS - 1);
  });
});
