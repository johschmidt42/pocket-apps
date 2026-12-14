import { describe, expect, it } from "vitest";
import { DIVING_BEETLE, WATER_SCORPION } from "../content/ambush.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { createState, type Divingbeetle, type Waterscorpion } from "../sim/state.ts";
import {
  beetleBubbles,
  beetleShadow,
  breathRing,
  bubblesAt,
  scorpionBubbles,
  strikeCone,
  warningRing,
} from "./ambush-marks.ts";

const HERE = { x: 10, y: 20 };

function beetle(state: Divingbeetle["state"], seconds = 0): Divingbeetle {
  const [enemy] = createState(1, { divingbeetles: { count: 1 } }).enemies;
  return { ...(enemy as Divingbeetle), state, stateTicks: ticksOf(seconds) };
}

function scorpion(state: Waterscorpion["state"], seconds = 0): Waterscorpion {
  const group = { count: 1, flow: 85, leafEvery: 1 };
  const [enemy] = createState(1, { waterscorpions: group }).enemies;
  return { ...(enemy as Waterscorpion), state, stateTicks: ticksOf(seconds), aimX: 0, aimY: 1 };
}

describe("the bubbles", () => {
  it("rise around their place, each at its own moment, and are the same for the same time", () => {
    const bubbles = bubblesAt(HERE, 1.234, 12, 30, 8, 1);
    expect(bubbles).toHaveLength(12);
    expect(new Set(bubbles.map(({ x }) => x)).size).toBe(12);
    for (const { x, y, size } of bubbles) {
      expect(Math.hypot(x - HERE.x, y - HERE.y)).toBeLessThan(33);
      expect(size).toBeGreaterThanOrEqual(0);
      expect(size).toBeLessThanOrEqual(8);
    }
    expect(bubblesAt(HERE, 1.234, 12, 30, 8, 1)).toEqual(bubbles);
  });

  it("get more until the beetle leaps; a shade loses only a few, and one in the air none", () => {
    const early = beetleBubbles(beetle("bubbling", 0.1), HERE, 1).length;
    const late = beetleBubbles(beetle("bubbling", 0.95), HERE, 1).length;
    expect(late).toBeGreaterThan(early);
    expect(beetleBubbles(beetle("hunting"), HERE, 1).length).toBeLessThan(early);
    expect(beetleBubbles(beetle("rising"), HERE, 1).length).toBeGreaterThan(0);
    expect(beetleBubbles(beetle("leaping"), HERE, 1)).toEqual([]);
  });

  it("show the tube of a sleeping water scorpion, behind its body", () => {
    const bubbles = scorpionBubbles(scorpion("drifting"), HERE, 1);
    expect(bubbles.length).toBeGreaterThan(0);
    for (const { y } of bubbles) expect(y).toBeLessThan(HERE.y - 30);
    expect(scorpionBubbles(scorpion("swimming"), HERE, 1)).toEqual([]);
  });
});

describe("the rings", () => {
  it("close around the place of the leap, and get clearer", () => {
    const early = warningRing(beetle("bubbling", 0.1))!;
    const late = warningRing(beetle("bubbling", DIVING_BEETLE.bubbleSeconds))!;
    expect(late.radius).toBeLessThan(early.radius);
    expect(late.radius).toBeGreaterThan(DIVING_BEETLE.radius);
    expect(late.clear).toBeGreaterThan(early.clear);
    expect(warningRing(beetle("hunting"))).toBeNull();
  });

  it("show the time that is left to hit a breathing beetle", () => {
    const start = breathRing(beetle("breathing"))!;
    const later = breathRing(beetle("breathing", DIVING_BEETLE.breathSeconds * 0.9))!;
    expect(start.clear).toBe(0);
    expect(later.clear).toBe(1);
    expect(later.radius).toBeLessThan(start.radius);
    expect(breathRing(beetle("swimming"))).toBeNull();
  });
});

it("a beetle in the air has a shadow that goes away from it as it rises", () => {
  const low = beetleShadow(beetle("leaping", 0.05))!;
  const high = beetleShadow(beetle("leaping", DIVING_BEETLE.leapSeconds / 2))!;
  expect(high.down).toBeGreaterThan(low.down);
  expect(high.dark).toBeLessThan(low.dark);
  expect(beetleShadow(beetle("swimming"))).toBeNull();
});

it("the cone of a water scorpion fills while its legs rise, then the strike fades", () => {
  expect(strikeCone(scorpion("drifting"))).toBeNull();
  expect(strikeCone(scorpion("raising", WATER_SCORPION.raiseSeconds))).toEqual({
    warn: 1,
    slash: 0,
  });
  expect(strikeCone(scorpion("striking"))).toEqual({ warn: 0, slash: 1 });
  expect(strikeCone(scorpion("folding", 0.1))!.slash).toBeLessThan(1);
  expect(strikeCone(scorpion("folding", WATER_SCORPION.foldSeconds))).toBeNull();
});
