import { describe, expect, test } from "vitest";
import { WINTER_MOTH } from "../content/autumn-fliers.ts";
import { autumnBumps } from "./autumn-bumps.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import {
  dropStar,
  growBranches,
  splintersOfStar,
  starGrown,
  starRadius,
  starWarning,
} from "./ice-stars.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState, type WinterMothFemale } from "./state.ts";
import type { IceStar } from "./state-autumn-fliers.ts";
import { step } from "./step.ts";
import { runFor, runUntil } from "./testing.ts";
import { heightOfFemale, isWinterMoth } from "./wintermoths.ts";

const { star: STAR, female: FEMALE } = WINTER_MOTH;
const FULL_AGE = Math.round(STAR.growSeconds * TICKS_PER_SECOND);

const malesOf = (state: GameState) => state.enemies.filter(isWinterMoth);
const femalesOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is WinterMothFemale => enemy.kind === "wintermothfemale");

function game(
  { count = 3, females = 0 } = {},
  { calls = false, stars = false, seconds = 3 } = {},
): GameState {
  const state = createState(1, { wintermoths: { count, females } });
  state.player.immortal = true;
  state.player.y = -400;
  if (!calls) state.attacks.wintermoth.callTicks = Infinity;
  if (!stars) for (const moth of malesOf(state)) moth.starTicks = Infinity;
  runFor(state, seconds);
  return state;
}
/** A star at this place. */
function star(state: GameState, x: number, y: number, parts: Partial<IceStar> = {}): IceStar {
  dropStar(state, { x, y }, parts.big ?? false);
  return Object.assign(state.attacks.wintermoth.stars.at(-1)!, parts);
}
const starsOf = (state: GameState) => state.attacks.wintermoth.stars;

describe("the males", () => {
  test("flutter in from the top and leave stars of ice, some of them low", () => {
    const state = game({ count: 4 }, { stars: true, seconds: 0 });
    expect(malesOf(state).every(({ y }) => y > state.field.top)).toBe(true);
    const events = runFor(state, 9);
    expect(events.map(({ type }) => type)).toContain("icestar-new");
    const lows = new Set<boolean>();
    for (let index = 0; index < 40; index++) {
      for (const moth of malesOf(state)) lows.add(moth.goalY < 0);
      runFor(state, 0.4);
    }
    expect(lows.size).toBe(2);
  });

  test("the sky holds only so many stars", () => {
    const state = game();
    for (let index = 0; index < STAR.most; index++) star(state, 0, 0);
    expect(dropStar(state, { x: 0, y: 0 }, false)).toBe(false);
    malesOf(state)[0]!.starTicks = 1;
    const events = runFor(state, 0.02);
    expect(events.some(({ type }) => type === "icestar-new")).toBe(false);
  });
});

describe("a star of ice", () => {
  test("grows, glows pink, and bursts into six arms with side branches", () => {
    const state = game();
    const one = star(state, 0, 100);
    expect(starGrown(one)).toBe(0);
    expect(starWarning(one)).toBe(0);
    const small = starRadius(one);
    const events = runFor(state, STAR.growSeconds - 0.2);
    expect(events.map(({ type }) => type)).toContain("icestar-warn");
    expect(starRadius(one)).toBeGreaterThan(small);
    expect(starWarning(one)).toBeGreaterThan(0.5);
    runUntil(state, () => starsOf(state).length === 0, 1);
    expect(state.drops).toHaveLength(6 * STAR.speeds.length);
    runFor(state, STAR.branch.seconds + 0.05);
    expect(state.drops.length).toBeGreaterThan(6 * STAR.speeds.length + 6);
    expect(state.drops.every(({ branch }) => branch === undefined)).toBe(true);
  });

  test("a large one has more drops, also between its arms", () => {
    const state = game();
    const big = star(state, 0, 100, { big: true, age: FULL_AGE - 1 });
    const same = star(state, 300, 100, { age: big.age });
    expect(starRadius(big)).toBeGreaterThan(starRadius(same));
    expect(splintersOfStar(big).reach).toBeGreaterThan(splintersOfStar(same).reach);
    starsOf(state).pop();
    runFor(state, 0.05);
    expect(state.drops).toHaveLength(6 * (STAR.bigSpeeds.length + 1));
  });

  test("sinks out of the field, and a full field takes no more drops", () => {
    const state = game();
    star(state, 0, -9999);
    runFor(state, 0.02);
    expect(starsOf(state)).toHaveLength(0);
    const drop = { x: 0, y: 300, prevX: 0, prevY: 300, speedX: 0, speedY: 10, radius: 8 };
    state.drops = Array.from({ length: STAR.mostDrops }, () => ({ ...drop }));
    state.drops[0]!.branch = 1;
    growBranches(state);
    expect(state.drops).toHaveLength(STAR.mostDrops);
  });
});

describe("the splinters", () => {
  test("a stone breaks a star: no arms, but its splinters hurt the moths near it, and the next star", () => {
    const state = game();
    const [near, far] = malesOf(state);
    Object.assign(near!, { x: 60, y: 100, prevX: 60, prevY: 100 });
    Object.assign(far!, { x: -500, y: 300, prevX: -500, prevY: 300 });
    const life = near!.hitPoints;
    star(state, 0, 100, { age: 100 });
    star(state, 90, 60, { age: 100 });
    star(state, 600, -100);
    state.fluffs.push({ x: 0, y: 100, prevX: 0, prevY: 100 } as never);
    const events: SimEvent[] = [];
    autumnBumps(state, events);
    expect(state.fluffs).toHaveLength(0);
    expect(events.some(({ type }) => type === "icestar-break")).toBe(true);
    expect(near!.hitPoints).toBeLessThan(life);
    expect(far!.hitPoints).toBe(WINTER_MOTH.hitPoints);
    expect(starsOf(state)).toHaveLength(2);
    runFor(state, WINTER_MOTH.splinters.fuseSeconds + 0.05);
    expect(starsOf(state)).toHaveLength(1);
    expect(state.drops).toHaveLength(0);
  });

  test("the stones of the gun break it, and the stone is gone", () => {
    const state = game({ count: 1 });
    Object.assign(malesOf(state)[0]!, { x: -500, y: 300 });
    Object.assign(state.player, { x: 0, y: -200, primary: "seeds", weapon: "seeds" });
    star(state, 0, -60);
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 70; tick++) events.push(...step(state, { ...NO_INPUT, fire: true }));
    expect(events.some(({ type }) => type === "icestar-break")).toBe(true);
  });

  test("the beam, the gas and a special burst break it too", () => {
    for (const parts of [
      { beam: { x: 0, fromY: -400, toY: 400, halfWidth: 10 } },
      { puffs: [{ x: 0, y: 100, radius: 60 }] },
      { specialBursts: [{ x: 50, y: 100, size: 1 }] },
    ]) {
      const state = game({ count: 1 });
      Object.assign(malesOf(state)[0]!, { x: -500, y: 300 });
      star(state, 0, 100);
      Object.assign(state, parts);
      const events: SimEvent[] = [];
      autumnBumps(state, events);
      expect(events.map(({ type }) => type)).toContain("icestar-break");
    }
  });
});

describe("the females", () => {
  test("walk, call, and a male takes one up: the pair makes large stars", () => {
    const state = game({ count: 1, females: 1 }, { calls: true, stars: true, seconds: 0 });
    const female = femalesOf(state)[0]!;
    const male = malesOf(state)[0]!;
    const events = runUntil(state, () => male.state === "courting", 9);
    expect(events.map(({ type }) => type)).toContain("wintermoth-call");
    expect(female.callTicks).toBeGreaterThan(0);
    const { x } = female;
    runFor(state, 0.2);
    expect(female.x).toBeCloseTo(x);
    runUntil(state, () => female.state === "carried", 9);
    expect(male.state).toBe("pairing");
    expect(heightOfFemale(female)).toBe(1);
    runUntil(state, () => starsOf(state).some(({ big }) => big), 5);
    // He dies: she falls to the ground and walks on.
    state.enemies = state.enemies.filter((enemy) => enemy !== male);
    runFor(state, 0.3);
    expect(female.state).toBe("falling");
    expect(heightOfFemale(female)).toBeLessThan(1);
    runUntil(state, () => female.state === "walking", 2);
    expect(heightOfFemale(female)).toBe(0);
  });

  test("she dies: he flies alone again, on his way to her and with her", () => {
    for (const now of ["courting", "pairing"] as const) {
      const state = game({ count: 1, females: 1 });
      const male = malesOf(state)[0]!;
      Object.assign(male, { state: now, mate: 99 });
      runFor(state, 0.02);
      expect(male).toMatchObject({ state: "fluttering", mate: null });
    }
  });

  test("without a free male, she calls nobody", () => {
    const state = game({ count: 1, females: 2 }, { seconds: 5 });
    malesOf(state)[0]!.state = "pairing";
    malesOf(state)[0]!.mate = femalesOf(state)[1]!.id;
    femalesOf(state)[1]!.state = "carried";
    femalesOf(state)[1]!.mate = malesOf(state)[0]!.id;
    state.attacks.wintermoth.callTicks = 1;
    runFor(state, 0.1);
    expect(femalesOf(state)[0]!.mate).toBeNull();
  });

  test("she walks from goal to goal in her area", () => {
    const state = game({ count: 1, females: 1 }, { seconds: 6 });
    const female = femalesOf(state)[0]!;
    Object.assign(female, { goalX: female.x, goalY: female.y });
    runFor(state, 0.05);
    expect(female.goalY).toBeGreaterThanOrEqual(FEMALE.area.bottom);
    expect(female.goalY).toBeLessThanOrEqual(FEMALE.area.top);
  });
});
