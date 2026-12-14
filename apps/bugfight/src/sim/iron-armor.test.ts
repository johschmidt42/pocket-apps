import { describe, expect, it } from "vitest";
import { IRON_PLATES, IRON_WOODLOUSE as BOSS } from "../content/ironwoodlouse.ts";
import type { SimEvent } from "./events.ts";
import {
  breakPlate,
  cracksOf,
  hitIron,
  ironDamage,
  ironParts,
  ironRadius,
  ironSparks,
  isSoftPlate,
  plateCircles,
  platesLeft,
  plateValue,
  softness,
  wearPlate,
} from "./iron-armor.ts";
import { ironPhase } from "./iron-testing.ts";
import type { IronWoodlouse } from "./state.ts";

/** It walks with closed plates, and a hit of 10 finds its plate 3. */
function walking(changes: Partial<IronWoodlouse> = {}) {
  const fight = ironPhase(2);
  Object.assign(fight.boss, { x: 0, openTicks: 0, bend: 0, curl: 0 }, changes);
  hitIron(fight.boss, { x: fight.boss.x, y: fight.boss.y - 100 }, 10);
  return fight;
}

describe("the armor of the Iron Woodlouse", () => {
  it("a hit finds the plate over it", () => {
    const { boss } = walking();
    expect(boss.hitPlate).toBe(3);
    const head = plateCircles(boss)[0]!;
    hitIron(boss, { x: head.x, y: boss.y - 100 }, 10);
    expect(boss.hitPlate).toBe(0);
  });

  it("closed iron stops most of it, and it makes sparks. An open gap lets more than all of it in", () => {
    const { boss } = walking();
    expect(ironDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.closed);
    expect(ironSparks(boss)).toBe(true);
    boss.openTicks = 5;
    expect(ironDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.open);
    expect(ironSparks(boss)).toBe(false);
    boss.state = "raging";
    expect(ironDamage(boss, 10)).toBe(0);
    expect(ironSparks(boss)).toBe(false);
  });

  it("a bare place takes the full hit", () => {
    const { boss } = walking();
    boss.plates[3]!.broken = true;
    expect(ironDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.bare);
  });

  it("the soft half takes less and less: the player sees how it hardens", () => {
    const { boss } = walking({ soft: "back", softTicks: BOSS.moult.softSeconds * 120 });
    expect(softness(boss)).toBe(1);
    const fresh = ironDamage(boss, 10);
    boss.softTicks /= 4;
    expect(ironDamage(boss, 10)).toBeLessThan(fresh);
    expect([2, 3].map((plate) => isSoftPlate(boss, plate))).toEqual([false, true]);
    boss.soft = "front";
    expect([2, 3].map((plate) => isSoftPlate(boss, plate))).toEqual([true, false]);
    expect(softness({ ...boss, soft: "none" })).toBe(0);
  });

  it("its wet face is open while it drinks, and the glowing iron is soft", () => {
    const { boss } = walking({ state: "drinking", hitPlate: 0 });
    boss.hitPlate = 0;
    expect(ironDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.bare);
    boss.state = "walking";
    boss.heat = 1;
    expect(ironDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.hot);
  });

  it("the ball takes the mean of its plates: a lost plate counts there too", () => {
    const { boss } = walking({ curl: 1 });
    const whole = ironDamage(boss, 70);
    boss.plates[0]!.broken = true;
    expect(ironDamage(boss, 70)).toBeCloseTo(whole + 10 * (BOSS.damage.bare - BOSS.damage.closed));
    expect(ironParts(boss)).toEqual([]);
  });

  it("in the wall, a stone in a joint goes in, and the circle of its middle is small", () => {
    const { boss } = walking({ spread: 1 });
    expect(ironRadius(boss)).toBe(BOSS.wall.radius);
    hitIron(boss, { x: boss.x + BOSS.wall.gap / 2 - 3, y: boss.y }, 10);
    expect(boss.hitJoint).toBe(true);
    expect(ironDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.open);
    hitIron(boss, { x: boss.x, y: boss.y }, 10);
    expect(boss.hitJoint).toBe(false);
  });
});

describe("the wear of its plates", () => {
  it("a plate gets cracks and breaks off for the whole fight", () => {
    const { state, boss } = walking();
    const events: SimEvent[] = [];
    boss.hitForce = BOSS.plates.hitPoints * 0.3;
    wearPlate(state, boss, events);
    expect(cracksOf(boss.plates[3]!)).toBe(1);
    expect(plateValue(boss, 3)).toBeGreaterThan(plateValue(boss, 4));
    boss.hitForce = BOSS.plates.hitPoints;
    wearPlate(state, boss, events);
    expect(events.map(({ type }) => type)).toEqual(["iron-crack", "iron-break"]);
    expect(platesLeft(boss)).toBe(IRON_PLATES - 1);
  });

  it("a coat on the stones wears it faster, and a hit in the wall too", () => {
    const { state, boss } = walking();
    state.player.coat = "chili";
    wearPlate(state, boss, []);
    expect(boss.plates[3]!.wear).toBeCloseTo(10 * BOSS.plates.coat);
    const wall = walking({ spread: 1 });
    wearPlate(wall.state, wall.boss, []);
    expect(wall.boss.plates[3]!.wear).toBeCloseTo(10 * BOSS.plates.wall);
  });

  it("does not wear in phase 1, in an open gap, and on a soft plate", () => {
    for (const changes of [
      { phase: 1 },
      { openTicks: 9 },
      { soft: "back", softTicks: 50 },
    ] as Partial<IronWoodlouse>[]) {
      const { state, boss } = walking(changes);
      wearPlate(state, boss, []);
      expect(boss.plates[3]!.wear).toBe(0);
      expect(boss.hitForce).toBe(0);
    }
  });

  it("keeps its last plates", () => {
    const { state, boss } = walking();
    boss.plates.forEach((plate, index) => {
      plate.broken = index > 3 || index < 1;
    });
    expect(platesLeft(boss)).toBe(3);
    const events: SimEvent[] = [];
    expect(breakPlate(boss, boss.plates[1]!, boss, events)).toBe(true);
    boss.hitForce = 10_000;
    wearPlate(state, boss, events);
    expect(platesLeft(boss)).toBe(BOSS.plates.least);
    expect(cracksOf(boss.plates[3]!)).toBe(3);
    expect(breakPlate(boss, boss.plates[1]!, boss, events)).toBe(false);
  });
});
