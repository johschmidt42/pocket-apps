import { describe, expect, it } from "vitest";
import {
  BARREL_FORK,
  COATING_FORK,
  DRUM_FORK,
  FORKS,
  forkOf,
  NO_FORKS,
  passed,
  stepOf,
  STONE_FORK,
  WAY_STEP_PRICES,
  WAY_STEPS,
  wayStepsOf,
  TOP_FORK,
  TRIGGER_FORK,
  underOf,
  wayAt,
  withWay,
} from "./forks.ts";
import { SEED_SHOOTER } from "./weapons.ts";

describe("the forks of the Kernspucker", () => {
  it("has the fork of the stones first: piercing or splitting stones", () => {
    expect(FORKS).toEqual([
      STONE_FORK,
      BARREL_FORK,
      DRUM_FORK,
      COATING_FORK,
      TOP_FORK,
      TRIGGER_FORK,
    ]);
    expect(STONE_FORK).toEqual({ id: "stones", part: "core", ways: ["pierce", "split"] });
    expect(forkOf("split")).toBe(STONE_FORK);
    expect(forkOf("long")).toBe(BARREL_FORK);
    expect(forkOf("refill")).toBe(DRUM_FORK);
    expect(forkOf("chili")).toBe(COATING_FORK);
    expect(forkOf("drawn")).toBe(TRIGGER_FORK);
    // Each fork has its own field: the coating does not replace the kind of the stones. It lies on top of it.
    expect(new Set(FORKS.map(({ part }) => part)).size).toBe(FORKS.length);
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

  it("puts the coating on top of the stones: each one changes without the other", () => {
    const pierce = withWay(NO_FORKS, "pierce");
    expect(passed({ pierce: 3 }, COATING_FORK)).toBe(false);
    expect(wayAt(pierce, COATING_FORK)).toBeNull();
    const chili = withWay(pierce, "chili");
    expect(chili).toEqual({ ...NO_FORKS, core: "pierce", coat: "chili" });
    expect([wayAt(chili, STONE_FORK), wayAt(chili, COATING_FORK)]).toEqual(["pierce", "chili"]);
    expect(passed({ pierce: 3, chili: 1 }, COATING_FORK)).toBe(true);
    expect(withWay(chili, "split")).toEqual({ ...NO_FORKS, core: "split", coat: "chili" });
    expect(withWay(chili, "resin")).toEqual({ ...NO_FORKS, core: "pierce", coat: "resin" });
  });

  it("puts the attachment on top of the barrel: the fork says which way stays under it", () => {
    const forks = withWay(withWay(withWay(NO_FORKS, "split"), "long"), "fan");
    expect(forks).toEqual({ ...NO_FORKS, core: "split", barrel: "long", top: "fan" });
    expect(FORKS.map((fork) => underOf(fork, forks))).toEqual([
      null,
      null,
      null,
      { fork: "coating", way: "split" },
      { fork: "top", way: "long" },
      null,
    ]);
    // A test start without the earlier forks: nothing lies under it.
    expect(underOf(TOP_FORK, NO_FORKS)).toBeNull();
  });

  it("knows the step of the way that Seven uses at each fork", () => {
    expect(stepOf(NO_FORKS, {}, STONE_FORK)).toBe(1);
    const split = withWay(NO_FORKS, "split");
    expect(stepOf(split, { pierce: 3, split: 2 }, STONE_FORK)).toBe(2);
    expect(stepOf(split, {}, STONE_FORK)).toBe(1);
    const resin = withWay(split, "resin");
    const ways = { split: 3, chili: 1, resin: 2 };
    expect(stepOf(resin, ways, STONE_FORK)).toBe(3);
    expect(stepOf(resin, ways, COATING_FORK)).toBe(2);
    expect(stepOf(withWay(resin, "chili"), ways, COATING_FORK)).toBe(1);
  });

  it("has a value for each step of each way, and a price for each step after the first one", () => {
    const {
      pierceThrough,
      pierceDamage,
      split,
      barrels,
      drums,
      chili,
      resin,
      fan,
      sight,
      triggers,
    } = SEED_SHOOTER;
    for (const values of [
      ...[pierceThrough, pierceDamage, split.count, split.damage],
      ...[barrels.double.damage, barrels.double.count, barrels.long.damage],
    ]) {
      expect(values).toHaveLength(wayStepsOf("stones"));
      expect([...values].sort((a, b) => a - b)).toEqual(values);
    }
    for (const values of [
      drums.refill.damage,
      drums.finale.blasts,
      chili.burn,
      chili.jumps,
      resin.splash,
      resin.more,
      fan.damage,
      sight.more,
      triggers.rapid.faster,
      triggers.drawn.damage,
    ]) {
      expect(values).toHaveLength(3);
      expect([...values].sort((a, b) => a - b)).toEqual(values);
    }
    expect(FORKS.map(({ id }) => wayStepsOf(id))).toEqual([4, 4, 3, 3, 3, 3]);
    expect(WAY_STEPS).toBe(4);
    expect(WAY_STEP_PRICES.stones).toEqual([150, 250, 500]);
    expect(WAY_STEP_PRICES.barrel).toEqual([200, 300, 500]);
  });
});
