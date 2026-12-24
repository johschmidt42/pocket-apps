import { describe, expect, it } from "vitest";
import { CAVE_COCOONS, cocoonsOf, NO_COCOONS, withCocoons } from "./hanging-cocoons.ts";

describe("the cocoons of a place", () => {
  it("are in the forms of the cave with waves, and nowhere else", () => {
    expect(cocoonsOf("cave", "mouth")).toBe(CAVE_COCOONS.mouth);
    expect(cocoonsOf("cave", "larder")).toBe(CAVE_COCOONS.larder);
    for (const form of ["glowthreads", "roost", "lair", null, undefined] as const)
      expect(cocoonsOf("cave", form)).toBeUndefined();
    expect(cocoonsOf("garden", null)).toBeUndefined();
  });

  it("come into a plain wave, but a wave can bring its own plan", () => {
    expect(withCocoons({}, "cave", "silk", true)).toEqual({ cocoons: CAVE_COCOONS.silk });
    expect(withCocoons({}, "cave", "silk", false)).toEqual({});
    expect(withCocoons({}, "cave", "lair", true)).toEqual({});
    const own = { cocoons: NO_COCOONS };
    expect(withCocoons(own, "cave", "silk", true)).toBe(own);
  });
});
