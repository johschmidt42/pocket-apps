import { describe, expect, test } from "vitest";
import { STAG_BEETLE } from "../content/stagbeetle.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, PLAYER_HIT_RADIUS, type StagBeetle } from "./state.ts";
import { step } from "./step.ts";
import {
  gapsOf,
  halfGap,
  moveRings,
  newRing,
  ringsHurt,
  ringTouches,
  toNearestGap,
} from "./year-rings.ts";

const { ring: RING } = STAG_BEETLE;
const FEET = { x: 0, y: 200 };

/** A wave of this radius with a gap straight down. */
const waveOf = (radius: number) => ({ ...newRing(FEET, -Math.PI / 2), radius });

describe("the waves in the year rings", () => {
  test("they run outwards, and they are gone out of the field", () => {
    let rings = [newRing(FEET, 0)];
    rings = moveRings(rings);
    expect(rings[0]?.radius).toBeCloseTo(RING.start + RING.speed / TICKS_PER_SECOND);
    expect(rings[0]?.prevRadius).toBe(RING.start);
    expect(moveRings([{ ...newRing(FEET, 0), radius: RING.end }])).toEqual([]);
  });

  test("each gap has the same width at each place, but near his feet it takes only a part of the wave", () => {
    expect(2 * halfGap(500) * 500).toBeCloseTo(RING.gap);
    expect(halfGap(10)).toBeCloseTo((Math.PI / RING.gaps) * RING.openPart);
    expect(gapsOf(waveOf(400))).toHaveLength(RING.gaps);
  });

  test("the way to the nearest gap goes to the left or to the right", () => {
    const ring = waveOf(400);
    expect(toNearestGap(ring, -Math.PI / 2)).toBeCloseTo(0);
    expect(toNearestGap(ring, -Math.PI / 2 - 0.2)).toBeCloseTo(0.2);
    expect(toNearestGap(ring, -Math.PI / 2 + 0.2)).toBeCloseTo(-0.2);
  });

  test("a ball in the middle of a gap passes, a ball beside it does not", () => {
    const ring = waveOf(400);
    const at = (angle: number, far = 400) => ({
      x: FEET.x + Math.cos(angle) * far,
      y: FEET.y + Math.sin(angle) * far,
    });
    expect(ringTouches(ring, at(-Math.PI / 2), PLAYER_HIT_RADIUS)).toBe(false);
    expect(ringTouches(ring, at(-Math.PI / 2 + 0.3), PLAYER_HIT_RADIUS)).toBe(true);
    // In front of the wave and behind it, nothing hurts.
    expect(ringTouches(ring, at(-Math.PI / 2 + 0.3, 450), PLAYER_HIT_RADIUS)).toBe(false);
    expect(ringTouches(ring, at(-Math.PI / 2 + 0.3, 350), PLAYER_HIT_RADIUS)).toBe(false);
  });

  test("a wave of the stag beetle hurts Seven", () => {
    const state = createState(1, BOSS_WAVES.stagbeetle);
    const boss = state.enemies.find((enemy): enemy is StagBeetle => enemy.kind === "stagbeetle")!;
    expect(ringsHurt(state)).toBe(false);
    const far = FEET.y - state.player.y;
    boss.rings = [{ ...newRing(FEET, -Math.PI / 2 + Math.PI / RING.gaps), radius: far }];
    expect(ringsHurt(state)).toBe(true);
    const { spots } = state.player;
    step(state, NO_INPUT);
    expect(state.player.spots).toBe(spots - 1);
  });
});
