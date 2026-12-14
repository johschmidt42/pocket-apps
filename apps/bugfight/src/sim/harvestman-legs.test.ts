import { describe, expect, test } from "vitest";
import { HARVESTMAN as BOSS, HARVESTMAN_FOOT } from "../content/harvestman.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { footReach, isFootHarmless, isFootHidden } from "./harvestman-feet.ts";
import {
  breakLeg,
  livingLegs,
  lostCircles,
  lostEnds,
  lostMoment,
  restPlace,
  setOf,
  startSweep,
  stepHome,
} from "./harvestman-legs.ts";
import { damageOf, hurt } from "./hits.ts";
import { createState, type Harvestman, type HarvestmanFoot } from "./state.ts";
import { runUntil } from "./testing.ts";

/** The fight after its cry: its feet stand at their places. Nothing can hurt Seven. */
function standing() {
  const state = createState(1, BOSS_WAVES.harvestman);
  state.player.immortal = true;
  state.round.again = true;
  const boss = state.enemies.find((enemy): enemy is Harvestman => enemy.kind === "harvestman")!;
  runUntil(state, () => boss.state === "stamping");
  return { state, boss };
}
const footOf = (state: ReturnType<typeof standing>["state"], leg: number) =>
  state.enemies.find(
    (enemy): enemy is HarvestmanFoot => enemy.kind === "harvestmanfoot" && enemy.leg === leg,
  );

describe("the legs of the harvestman", () => {
  test("two neighbors are never in the same set, so it never lifts both", () => {
    const { boss } = standing();
    for (const side of [1, -1]) {
      const sets = boss.legs.filter((leg) => leg.side === side).map(setOf);
      expect(sets).toEqual(side === 1 ? [0, 1, 0, 1] : [1, 0, 1, 0]);
    }
  });

  test("with fewer legs, the legs of a side share the whole side", () => {
    const { boss } = standing();
    const right = boss.legs.filter(({ side }) => side === 1);
    const front = () => restPlace(boss, right[3]!, { x: 0, y: 0 });
    const before = front();
    breakLeg(boss, []);
    const events: SimEvent[] = [];
    while (livingLegs(boss).length > 4) breakLeg(boss, events);
    expect(events[0]).toMatchObject({ type: "harvestman-break" });
    // Two legs stay on each side: it never falls over.
    for (const side of [1, -1])
      expect(livingLegs(boss).filter((leg) => leg.side === side)).toHaveLength(2);
    breakLeg(boss, events);
    expect(livingLegs(boss)).toHaveLength(4);
    expect(front()).not.toEqual(before);
  });

  test("it steps only with the feet that are away from their places", () => {
    const { boss } = standing();
    for (const leg of boss.legs) leg.step = null;
    for (const leg of boss.legs) Object.assign(leg, restPlace(boss, leg, boss));
    stepHome(boss, boss);
    expect(boss.legs.every(({ step }) => step === null)).toBe(true);
    stepHome(boss, { x: boss.x + 200, y: boss.y });
    expect(boss.legs.every(({ step }) => step !== null)).toBe(true);
  });

  test("a sweep needs a free leg", () => {
    const { state, boss } = standing();
    stepHome(boss, { x: boss.x + 250, y: boss.y });
    expect(startSweep(state, boss, 1)).toBe(false);
    for (const leg of boss.legs) leg.step = null;
    expect(startSweep(state, boss, -1)).toBe(true);
    expect(boss.legs[boss.sweeps[0]!.leg]!.side).toBe(-1);
  });

  test("the leg that took the most shots breaks off, twitches on the ground, then lies still and goes", () => {
    const { state, boss } = standing();
    boss.legs[4]!.hurt = 99;
    breakLeg(boss, []);
    const lost = boss.legs[4]!.lost!;
    expect(lostMoment(lost).doing).toBe("falling");
    expect(lostCircles(lost)).toHaveLength(0);
    runUntil(state, () => footOf(state, 4)!.state === "twitching");
    expect(lostCircles(lost).length).toBeGreaterThan(5);
    expect(isFootHidden(footOf(state, 4)!)).toBe(true);
    expect(isFootHarmless(footOf(state, 4)!)).toBe(false);
    // It trembles, and its next place is fixed. Then it jerks there.
    runUntil(state, () => lostMoment(lost).doing === "jerking");
    const { toX, toY } = lost;
    runUntil(state, () => lostMoment(lost).doing === "trembling");
    expect(Math.hypot(lost.x - toX, lost.y - toY)).toBeLessThan(BOSS.lost.jump);
    const { root, foot } = lostEnds(lost);
    expect(Math.hypot(root.x - foot.x, root.y - foot.y)).toBeCloseTo(BOSS.lost.length);
    runUntil(state, () => footOf(state, 4)!.state === "still", 9);
    expect(lostCircles(lost)).toHaveLength(0);
    runUntil(state, () => footOf(state, 4) === undefined, 4);
    expect(footOf(state, 4)).toBeUndefined();
    expect(lostMoment(lost)).toEqual({ doing: "gone" });
  });
});

describe("the feet of the harvestman", () => {
  test("a shot at a standing foot counts for its life, and the foot is whole again", () => {
    const { state, boss } = standing();
    const foot = footOf(state, 2)!;
    runUntil(state, () => foot.state === "standing");
    const before = boss.hitPoints;
    hurt(state, foot, damageOf(foot, "stone", 50), []);
    expect(before - boss.hitPoints).toBeCloseTo(50 * BOSS.footDamage);
    expect(foot.hitPoints).toBe(HARVESTMAN_FOOT.hitPoints);
    expect(boss.legs[2]!.hurt).toBeCloseTo(50 * BOSS.footDamage);
  });

  test("a foot in the air touches nothing. When it comes down, it hurts in a wider circle", () => {
    const { state, boss } = standing();
    const up = () => boss.legs.findIndex(({ lift }) => lift > 0.5);
    runUntil(state, () => up() >= 0);
    const foot = footOf(state, up())!;
    runUntil(state, () => foot.state === "air");
    expect([isFootHidden(foot), isFootHarmless(foot)]).toEqual([true, true]);
    runUntil(state, () => foot.state === "landing");
    expect(isFootHarmless(foot)).toBe(false);
    expect(footReach(foot)).toBeGreaterThan(HARVESTMAN_FOOT.radius * 2);
    runUntil(state, () => foot.state === "standing");
    expect(footReach(foot)).toBe(HARVESTMAN_FOOT.radius);
  });

  test("after a cry, a foot under Seven stays harmless for a moment: he can fly off it", () => {
    const { state, boss } = standing();
    const foot = footOf(state, 6)!;
    boss.state = "raging";
    boss.stateTicks = 0;
    runUntil(state, () => foot.state === "calm");
    Object.assign(state.player, { x: foot.x, y: foot.y });
    boss.state = "hunting";
    runUntil(state, () => foot.stateTicks > 60);
    expect(foot.state).toBe("calm");
    runUntil(state, () => foot.state !== "calm");
    expect(foot.state).toBe("standing");
  });
});
