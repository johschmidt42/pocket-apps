import { describe, expect, it } from "vitest";
import {
  BARREL_FORK,
  FORKS,
  forkOf,
  isWayOf,
  NO_FORKS,
  STONE_FORK,
  swapsOf,
  wayAt,
  withWay,
} from "./forks.ts";

describe("the forks of the Kernspucker", () => {
  it("has the fork of the stones first: piercing or splitting stones", () => {
    expect(FORKS).toEqual([STONE_FORK, BARREL_FORK]);
    expect(STONE_FORK).toEqual({ part: "core", ways: ["pierce", "split"] });
    expect(forkOf("split")).toBe(STONE_FORK);
    expect(forkOf("long")).toBe(BARREL_FORK);
  });

  it("knows the way that the player took at a fork, and the way to swap to", () => {
    expect(wayAt(NO_FORKS, STONE_FORK)).toBeNull();
    expect(swapsOf(NO_FORKS)).toEqual([]);
    const pierce = withWay(NO_FORKS, "pierce");
    expect(pierce).toEqual({ ...NO_FORKS, core: "pierce" });
    expect(wayAt(pierce, STONE_FORK)).toBe("pierce");
    expect(swapsOf(pierce)).toEqual(["split"]);
    // A player with two ways can swap each one.
    const two = withWay(pierce, "long");
    expect(two).toEqual({ ...NO_FORKS, core: "pierce", barrel: "long" });
    expect(swapsOf(two)).toEqual(["split", "double"]);
    expect([
      isWayOf("double", BARREL_FORK),
      isWayOf("double", STONE_FORK),
      isWayOf("double", null),
    ]).toEqual([true, false, false]);
    // A core of another fork (a prototype of the address) is no way of this fork.
    expect(wayAt({ ...NO_FORKS, core: "chili" }, STONE_FORK)).toBeNull();
  });
});
