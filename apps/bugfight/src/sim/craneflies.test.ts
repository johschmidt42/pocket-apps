import { describe, expect, test } from "vitest";
import { CRANE_FLY } from "../content/ivy-guests.ts";
import type { SimEvent } from "./events.ts";
import {
  farFromLeg,
  isCraneFly,
  kickWarning,
  legAngle,
  legsLeft,
  legTargets,
  shedLegClear,
  shedLegPoints,
  shedLegsHurt,
  strikeCraneFly,
  throwOffLeg,
} from "./craneflies.ts";
import { createState, type CraneFly, type GameState } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

/** One fly dances in the field. */
function game(): { state: GameState; fly: CraneFly } {
  const state = createState(1, { craneflies: { count: 1, top: 200 } });
  Object.assign(state.player, { immortal: true, y: -400 });
  state.attacks.cranefly.ticks = Infinity;
  const fly = state.enemies.find(isCraneFly)!;
  runUntil(state, () => fly.state === "dancing", 4);
  return { state, fly };
}

/** A stone at this place. */
function stoneAt(state: GameState, x: number, y: number): void {
  const stone = { ...{ x, y, prevX: x, prevY: y - 1, speedX: 0, speedY: 1 }, radius: 4 };
  state.seeds.push({ ...stone, damage: 5, pierce: 0, hit: [] } as never);
}

/** The foot of a leg. */
function footOf(fly: CraneFly, leg: number) {
  const angle = legAngle(fly, leg);
  const { reach } = CRANE_FLY.leg;
  return { x: fly.x + Math.cos(angle) * reach, y: fly.y + Math.sin(angle) * reach };
}

function loseLegs(state: GameState, fly: CraneFly, count: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let leg = 0; leg < count; leg++) {
    fly.struck = leg;
    throwOffLeg(state, fly, events);
  }
  return events;
}

describe("the crane flies", () => {
  test("dance up and down through the field, and come up again", () => {
    const { state, fly } = game();
    const from = fly.homeY;
    runFor(state, 2);
    expect(fly.homeY).toBeLessThan(from);
    runUntil(state, () => fly.way === 1, 20);
    runUntil(state, () => fly.way === -1, 20);
    expect(Math.abs(fly.x)).toBeLessThan(800);
  });

  test("a stone on a foot takes this leg, not the life", () => {
    const { state, fly } = game();
    const { hitPoints } = fly;
    const foot = footOf(fly, 1);
    stoneAt(state, foot.x, foot.y);
    const events = runFor(state, 0.02);
    expect(events.some(({ type }) => type === "cranefly-leg")).toBe(true);
    expect(fly.legs[1]).toBe(false);
    expect(legsLeft(fly)).toBe(5);
    expect(fly.hitPoints).toBe(hitPoints);
    expect(state.shedLegs).toHaveLength(1);
    // For a moment, no stone finds the next leg.
    expect(legTargets(fly)).toEqual([]);
    runFor(state, CRANE_FLY.leg.grace + 0.05);
    expect(legTargets(fly)).toHaveLength(15);
  });

  test("a stone on the body kills it at once", () => {
    const { state, fly } = game();
    stoneAt(state, fly.x, fly.y);
    runFor(state, 0.02);
    expect(state.enemies).not.toContain(fly);
  });

  test("a hit far away finds the nearest leg, and without legs the body", () => {
    const { state, fly } = game();
    strikeCraneFly(fly, footOf(fly, 4));
    expect(fly.struck).toBe(4);
    loseLegs(state, fly, 6);
    strikeCraneFly(fly, { x: fly.x + 80, y: fly.y });
    expect(fly.struck).toBe("body");
    expect(throwOffLeg(state, fly, [])).toBe(false);
  });

  test("it spreads its legs, then each foot throws a drop: fewer legs, fewer drops", () => {
    const { state, fly } = game();
    loseLegs(state, fly, 2);
    state.shedLegs = [];
    state.attacks.cranefly.ticks = 1;
    const events = runFor(state, 0.05);
    expect(fly.state).toBe("spreading");
    expect(events.some(({ type }) => type === "cranefly-spread")).toBe(true);
    state.attacks.cranefly.ticks = Infinity;
    const later = runUntil(state, () => fly.state === "dancing", 2);
    expect(later.some(({ type }) => type === "cranefly-shake")).toBe(true);
    expect(state.drops).toHaveLength(4);
  });

  test("right over Seven, it does not shake its feet", () => {
    const { state, fly } = game();
    Object.assign(state.player, { x: fly.x, y: fly.y });
    state.attacks.cranefly.ticks = 1;
    runFor(state, 0.02);
    expect(fly.state).toBe("dancing");
  });

  test("without a leg, it darts at Seven, and then it dances again", () => {
    const { state, fly } = game();
    loseLegs(state, fly, 6);
    state.shedLegs = [];
    state.attacks.cranefly.ticks = 1;
    const events = runFor(state, 0.05);
    expect(events.some(({ type }) => type === "cranefly-dart")).toBe(true);
    state.attacks.cranefly.ticks = Infinity;
    const farOf = () => Math.hypot(fly.x - state.player.x, fly.y - state.player.y);
    const before = farOf();
    let nearest = before;
    runUntil(
      state,
      () => {
        nearest = Math.min(nearest, farOf());
        return fly.state === "dancing";
      },
      5,
    );
    expect(nearest).toBeLessThan(before / 3);
  });
});

describe("a leg on the floor", () => {
  test("falls, twitches, gets hot, kicks out drops and fades", () => {
    const { state, fly } = game();
    loseLegs(state, fly, 1);
    const leg = state.shedLegs[0]!;
    expect(kickWarning(leg)).toBe(0);
    expect(shedLegClear(leg)).toBe(1);
    leg.x = 0;
    leg.y = 300;
    runUntil(state, () => kickWarning(leg) > 0.8, 4);
    const events = runUntil(state, () => state.drops.length > 0, 1);
    expect(events.some(({ type }) => type === "cranefly-kick")).toBe(true);
    expect(state.drops).toHaveLength(CRANE_FLY.shed.drops);
    runUntil(state, () => shedLegClear(leg) < 0.5, 8);
    expect(kickWarning(leg)).toBe(0);
    runUntil(state, () => state.shedLegs.length === 0, 2);
  });

  test("kicks without drops while too many are in the field", () => {
    const { state, fly } = game();
    loseLegs(state, fly, 1);
    state.shedLegs[0]!.y = 300;
    const drop = { ...{ x: 0, y: 0, prevX: 0, prevY: 0, speedX: 0, speedY: 0, radius: 5 } };
    state.drops = Array.from({ length: 90 }, () => ({ ...drop }));
    const events = runUntil(state, () => state.shedLegs.length === 0, 9);
    expect(events.some(({ type }) => type === "cranefly-kick")).toBe(true);
    expect(state.drops).toHaveLength(90);
  });

  test("hurts at a touch: along the whole leg, with its knee", () => {
    const { state, fly } = game();
    loseLegs(state, fly, 1);
    const leg = state.shedLegs[0]!;
    const [hip, knee, foot] = shedLegPoints(leg);
    for (const point of [hip, knee, foot]) {
      Object.assign(state.player, point);
      leg.ticks = 100;
      expect(shedLegsHurt(state, 5)).toBe(true);
      // While it comes off, and while it fades, it does not.
      leg.ticks = 2;
      expect(shedLegsHurt(state, 5)).toBe(false);
      leg.ticks = CRANE_FLY.shed.lifeSeconds * 120 - 5;
      expect(shedLegsHurt(state, 5)).toBe(false);
    }
    expect(farFromLeg({ x: leg.x + 200, y: leg.y }, leg)).toBeGreaterThan(100);
  });

  test("the oldest leg goes when too many lie there", () => {
    const { state, fly } = game();
    for (let time = 0; time < 5; time++) loseLegs(state, fly, 6);
    expect(state.shedLegs).toHaveLength(CRANE_FLY.shed.most);
  });
});
