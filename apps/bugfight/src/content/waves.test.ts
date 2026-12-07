import { describe, expect, test } from "vitest";
import { BLOCK_PATTERNS, ENEMY_CHOICES, WAVES, withEntry, withPattern } from "./waves.ts";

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

  test("a way in goes to each block, also in a mixed wave; the other enemies stay as they are", () => {
    const mixed = { ...WAVES.ants, ...WAVES.leafcutters, ...WAVES.mosquitoes };
    const entered = withEntry(mixed, "swoop");
    expect(entered.ants?.entry).toBe("swoop");
    expect(entered.leafcutters?.entry).toBe("swoop");
    expect(entered.ants?.formation).toBe(mixed.ants?.formation);
    expect(entered.mosquitoes).toBe(mixed.mosquitoes);
    expect(mixed.ants?.entry).toBe("corners");
  });

  test("a mixed wave and a wave with no block keep their places", () => {
    const ring = { formation: "ring" } as const;
    expect(withPattern(WAVES.weavers, ring)).toBe(WAVES.weavers);
    expect(withPattern(WAVES.all, ring)).toBe(WAVES.all);
    expect(withPattern(WAVES.mosquitoes, ring)).toEqual(WAVES.mosquitoes);
  });

  test("the first pattern is the classic block, and each formation and way in comes two times", () => {
    expect(BLOCK_PATTERNS[0]).toEqual({ formation: "block", entry: "corners", flights: 1 });
    const count = (key: "formation" | "entry", value: string) =>
      BLOCK_PATTERNS.filter((pattern) => pattern[key] === value).length;
    for (const formation of ["block", "wedge", "ring", "wings"]) {
      expect(count("formation", formation)).toBe(2);
    }
    for (const entry of ["corners", "snake", "rain", "loop"]) expect(count("entry", entry)).toBe(2);
  });
});

test("all choices of the enemies fit in two rows of 14 on the setup screen: a third row makes the panel too high", () => {
  expect(ENEMY_CHOICES.length).toBeLessThanOrEqual(2 * 14);
});
