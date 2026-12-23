import { describe, expect, test } from "vitest";
import {
  breakGapRings,
  fitGap,
  gapRingHurts,
  gapRingStrength,
  gapRingTouches,
  moveGapRings,
  offGapOf,
  openGapRing,
  RING_BREAK_SECONDS,
  turnGap,
  type GapRing,
} from "./song-rings.ts";
import { TICKS_PER_SECOND } from "./field.ts";

const DOWN = -Math.PI / 2;

/** A ring with its gap straight down. */
const ring = (change: Partial<GapRing> = {}): GapRing => ({
  ...openGapRing({
    ...{ id: 1, singer: 7, x: 0, y: 300, radius: 200, speed: 240, reach: 800 },
    ...{ gap: DOWN, gapHalf: 0.3, half: 6 },
  }),
  ...change,
});

describe("a ring of sound with a gap", () => {
  test("grows, and is gone at the end of its way", () => {
    let rings = [ring()];
    rings = moveGapRings(rings);
    expect(rings[0]!.radius).toBeCloseTo(202);
    for (let tick = 0; tick < 3 * TICKS_PER_SECOND; tick++) rings = moveGapRings(rings);
    expect(rings).toHaveLength(0);
  });

  test("its line hurts, the gap in it does not, and no place inside or outside of it", () => {
    const one = ring();
    expect(gapRingTouches(one, { x: 200, y: 300 }, 10)).toBe(true);
    expect(gapRingTouches(one, { x: 0, y: 500 }, 10)).toBe(true);
    expect(gapRingTouches(one, { x: 0, y: 100 }, 10)).toBe(false);
    expect(gapRingTouches(one, { x: 0, y: 300 }, 10)).toBe(false);
    expect(gapRingTouches(one, { x: 260, y: 300 }, 10)).toBe(false);
  });

  test("knows how far a place is beside its gap, on the short way around", () => {
    expect(offGapOf(ring(), { x: 0, y: 0 })).toBeCloseTo(0);
    expect(offGapOf(ring(), { x: 200, y: 300 })).toBeCloseTo(Math.PI / 2);
    expect(offGapOf(ring({ gap: 3 }), { x: -100, y: 290 })).toBeGreaterThan(0);
  });

  test("fades at the end of its way: then it hurts no more", () => {
    expect(gapRingStrength(ring())).toBe(1);
    const old = ring({ radius: 780 });
    expect(gapRingStrength(old)).toBeLessThan(0.3);
    expect(gapRingHurts(old)).toBe(false);
    expect(gapRingTouches(old, { x: 780, y: 300 }, 10)).toBe(false);
  });

  test("breaks with its singer, and fades fast", () => {
    let rings = [ring(), ring({ id: 2, singer: 8 })];
    expect(breakGapRings(rings, 7)).toBe(1);
    expect(breakGapRings(rings, 7)).toBe(0);
    expect(gapRingTouches(rings[0]!, { x: 200, y: 300 }, 10)).toBe(false);
    for (let tick = 0; tick < RING_BREAK_SECONDS * 60; tick++) rings = moveGapRings(rings);
    expect(gapRingStrength(rings[0]!)).toBeCloseTo(0.5, 1);
    for (let tick = 0; tick < RING_BREAK_SECONDS * 70; tick++) rings = moveGapRings(rings);
    expect(rings.map(({ singer }) => singer)).toEqual([8]);
  });
});

describe("the direction of the next gap", () => {
  test("turns a step on, and turns back at the end of its room", () => {
    expect(turnGap(DOWN, 1, 0.3, 1)).toEqual({ gap: DOWN + 0.3, way: 1 });
    const back = turnGap(DOWN + 0.9, 1, 0.3, 1);
    expect(back.way).toBe(-1);
    expect(back.gap).toBeCloseTo(DOWN + 0.6);
    const other = turnGap(DOWN - 0.9, -1, 0.3, 1);
    expect(other.way).toBe(1);
    expect(other.gap).toBeCloseTo(DOWN - 0.6);
  });

  test("takes the first one that has a way from the gaps of the other rings", () => {
    const next = { x: 0, y: 300, radius: 40, speed: 240 };
    expect(fitGap([], next, [DOWN + 1, DOWN], -150, 400)).toBe(DOWN + 1);
    // Another ring comes to Seven at the same time, with its gap at the right side.
    const other = ring({ radius: 60, gap: DOWN + 0.7 });
    expect(fitGap([other], next, [DOWN - 0.7, DOWN + 0.7], -150, 400)).toBe(DOWN + 0.7);
    // None is good: the one with the smallest miss.
    expect(fitGap([other], next, [DOWN - 0.9, DOWN - 0.1], -150, 10)).toBe(DOWN - 0.1);
    expect(fitGap([], next, [], -150, 400)).toBe(DOWN);
  });

  test("does not look at rings that hurt no more, or that passed him", () => {
    const next = { x: 0, y: 300, radius: 40, speed: 240 };
    const past = [
      ring({ radius: 640, gap: DOWN + 0.7 }),
      ring({ radius: 60, gap: DOWN + 0.7, brokenTicks: 0 }),
      ring({ y: -300, gap: DOWN + 0.7 }),
    ];
    expect(fitGap(past, next, [DOWN - 0.7, DOWN + 0.7], -150, 10)).toBe(DOWN - 0.7);
  });
});
