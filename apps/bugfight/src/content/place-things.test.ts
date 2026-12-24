import { describe, expect, it } from "vitest";
import { withPlaceThings } from "./place-things.ts";

const WAVES = { boss: false, plain: true };

describe("the things of a place", () => {
  it("gives a wave the things of its own place, and no others", () => {
    expect(Object.keys(withPlaceThings({}, "cave", "larder", WAVES))).toEqual(["cocoons"]);
    expect(Object.keys(withPlaceThings({}, "autumn", "oak", WAVES))).toEqual(["husks"]);
    expect(Object.keys(withPlaceThings({}, "sunflowers", "stubble", WAVES))).toEqual(["seedheads"]);
  });

  it("leaves the arena of a boss and the free play without a form empty", () => {
    expect(withPlaceThings({}, "cave", "larder", { boss: true, plain: false })).toEqual({});
    expect(withPlaceThings({}, "autumn", undefined, WAVES)).toEqual({});
  });
});
