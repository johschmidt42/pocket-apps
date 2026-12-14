import { describe, expect, test } from "vitest";
import { isOneOf } from "@pocket-apps/core/one-of";
import {
  BAND_MOTIONS,
  BLOCK_ENTRIES,
  BLOCK_FORMATIONS,
  BLOCK_MOTIONS,
  WATER_ENTRIES,
} from "./enemies.ts";
import { SCENES, type SceneName } from "./scenes.ts";
import {
  BLOCK_PATTERNS,
  blocksIn,
  patternsOn,
  POND_PATTERNS,
  WAVES,
  withMoves,
  withPattern,
} from "./waves.ts";
import { WAVE_ITEMS } from "./rounds.ts";

describe("the patterns of a block", () => {
  test("a wave of one block alone gets the pattern", () => {
    const ring = { formation: "ring", entry: "loop", flights: 2 } as const;
    expect(withPattern(WAVES.ants, ring).ants).toMatchObject(ring);
    expect(withPattern(WAVES.carpenters, ring).carpenters).toMatchObject(ring);
    expect(withPattern(WAVES.fireants, ring).fireants).toMatchObject(ring);
    expect(withPattern(WAVES.leafcutters, ring).leafcutters).toMatchObject(ring);
    // The wave itself stays as it was.
    expect(WAVES.ants.ants).toMatchObject({ formation: "block", entry: "corners" });
  });

  test("a mixed wave of blocks gets the way in and a motion that moves its bands in step; other waves stay", () => {
    const blocks = { ...WAVES.ants, ...WAVES.fireants };
    const orbit = withPattern(blocks, { formation: "ring", entry: "sides", motion: "orbit" });
    expect(orbit.ants).toMatchObject({ entry: "sides", motion: "orbit" });
    expect(orbit.fireants).toMatchObject({ entry: "sides", motion: "orbit" });
    // Each block keeps its formation in its band.
    expect(orbit.ants?.formation).toBe(blocks.ants?.formation);
    // The pendulum tilts each block alone: a mixed wave keeps its moves.
    expect(withPattern(blocks, { entry: "sides", motion: "pendulum" })).toBe(blocks);
    // A wave with other enemies than blocks keeps its moves.
    const mixed = { ...WAVES.ants, ...WAVES.mosquitoes };
    expect(withPattern(mixed, { entry: "sides", motion: "orbit" })).toBe(mixed);
  });

  test("the moves go to each block, also in a mixed wave; the other enemies stay as they are", () => {
    const mixed = { ...WAVES.ants, ...WAVES.leafcutters, ...WAVES.mosquitoes };
    const moved = withMoves(mixed, { entry: "swoop", motion: "orbit", formation: "ring" });
    expect(moved.ants).toMatchObject({ entry: "swoop", motion: "orbit" });
    expect(moved.leafcutters).toMatchObject({ entry: "swoop", motion: "orbit" });
    // A mixed wave keeps its formations: each block has its band.
    expect(moved.ants?.formation).toBe(mixed.ants?.formation);
    expect(moved.mosquitoes).toBe(mixed.mosquitoes);
    expect(mixed.ants?.entry).toBe("corners");
    expect(blocksIn(moved)).toBe(2);
    // A block alone takes the formation too.
    const alone = withMoves(WAVES.fireants, { entry: "rise", motion: "dive", formation: "wheels" });
    expect(alone.fireants).toMatchObject({ entry: "rise", motion: "dive", formation: "wheels" });
    expect(withMoves(WAVES.fireants, { entry: "rise", motion: "dive" }).fireants?.formation).toBe(
      "block",
    );
  });

  test("a mixed wave and a wave with no block keep their places", () => {
    const ring = { formation: "ring" } as const;
    expect(withPattern(WAVES.weavers, ring)).toBe(WAVES.weavers);
    expect(withPattern(WAVES.all, ring)).toBe(WAVES.all);
    expect(withPattern(WAVES.mosquitoes, ring)).toEqual(WAVES.mosquitoes);
  });

  test("the first pattern is the classic block; each formation, way in and motion comes at least two times", () => {
    expect(BLOCK_PATTERNS[0]).toEqual({
      formation: "block",
      entry: "corners",
      flights: 1,
      motion: "sway",
    });
    const all = [...BLOCK_PATTERNS, ...POND_PATTERNS];
    const count = (key: "formation" | "motion", value: string) =>
      all.filter((pattern) => pattern[key] === value).length;
    for (const formation of BLOCK_FORMATIONS)
      expect(count("formation", formation)).toBeGreaterThanOrEqual(2);
    // A flyby and the lanes have no way in: their entry does not count.
    for (const entry of BLOCK_ENTRIES) {
      const real = all.filter((one) => "entry" in one && one.entry === entry);
      expect(real.length).toBeGreaterThanOrEqual(2);
    }
    for (const motion of BLOCK_MOTIONS) expect(count("motion", motion)).toBeGreaterThanOrEqual(2);
    // No two patterns are the same, and two patterns in a row have other motions, in each scene.
    const names = all.map((pattern) => JSON.stringify(pattern));
    expect(new Set(names).size).toBe(names.length);
    for (const patterns of [patternsOn("garden"), patternsOn("pond")]) {
      patterns.forEach((pattern, index) => {
        const next = patterns[(index + 1) % patterns.length];
        expect(next?.motion).not.toBe(pattern.motion);
      });
    }
    expect(BAND_MOTIONS).not.toContain("pendulum");
  });

  test("a way in that needs water comes only on the pond; there, the patterns of the pond come first", () => {
    const wet = (scene: SceneName) =>
      patternsOn(scene).filter((one) => "entry" in one && isOneOf(WATER_ENTRIES, one.entry));
    for (const scene of SCENES.filter((one) => one !== "pond")) expect(wet(scene)).toEqual([]);
    expect(wet("pond").length).toBeGreaterThan(4);
    expect(patternsOn("pond").slice(0, POND_PATTERNS.length)).toEqual(POND_PATTERNS);
  });
});

// The rows had 14 items until chapter 3, then 18, and 21 with the enemies of the pond, with smaller icons each time
// (`round-choice.tsx`): the rule is the same, two rows and no third one. The next chapter needs another way.
test("all choices of the enemies fit in two rows of 21 on the setup screen: a third row makes the panel too high", () => {
  // With the dice at the end.
  expect(WAVE_ITEMS.length).toBeLessThanOrEqual(2 * 21);
});
