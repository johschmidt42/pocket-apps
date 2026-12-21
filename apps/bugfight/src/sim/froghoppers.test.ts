import { describe, expect, test } from "vitest";
import { FROGHOPPER } from "../content/pests.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import {
  catchInFoam,
  foamRadius,
  foamsOf,
  heightOfHopper,
  isOverSeven,
  leapSeconds,
  lineOfHopper,
  pounceGoal,
} from "./froghoppers.ts";
import { seedHits } from "./hits.ts";
import { createState, type Froghopper, type GameState, type Seed } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const { leap, pounce, foam: FOAM } = FROGHOPPER;

const hoppersOf = (state: GameState): Froghopper[] =>
  state.enemies.filter((enemy): enemy is Froghopper => enemy.kind === "froghopper");

/** A wave of froghoppers with a Seven that nothing hurts. No pounce comes unless the test wants it. */
function game(many = 4, { pounces = false } = {}): GameState {
  const state = createState(1, { froghoppers: { count: many, top: 320 } });
  state.player.immortal = true;
  if (!pounces) state.attacks.froghopper.pounceTicks = Infinity;
  return state;
}

/** All froghoppers sit on their first places. */
function sitting(many = 4, options = {}): GameState {
  const state = game(many, options);
  runUntil(state, () => hoppersOf(state).every((hopper) => hopper.state === "sitting"), 6);
  return state;
}

const stoneAt = (x: number, y: number): Seed =>
  ({
    ...{ x, y, prevX: x, prevY: y - 8, speedX: 0, speedY: 900, radius: 7, damage: 20 },
    ...{ kind: "stone", coat: null, pierce: 0, hit: [], finale: false },
  }) as unknown as Seed;

describe("the leap", () => {
  test("they leap in from the sides to their places", () => {
    const state = game();
    for (const hopper of hoppersOf(state))
      expect(Math.abs(hopper.x)).toBeGreaterThan(FIELD.width / 2);
    runUntil(state, () => hoppersOf(state).every((hopper) => hopper.state === "sitting"), 6);
    for (const hopper of hoppersOf(state)) {
      expect(Math.abs(hopper.x)).toBeLessThanOrEqual(leap.area.x);
      expect(hopper.y).toBeLessThanOrEqual(320);
      expect(hopper.y).toBeGreaterThanOrEqual(leap.area.lowest);
    }
  });

  test("it crouches first, then it leaps in a flat arc: on its way, not at once at its goal", () => {
    const state = sitting(1);
    const [hopper] = hoppersOf(state);
    const crouched = runUntil(state, () => hopper!.state === "crouching", 4);
    expect(crouched.some((event) => event.type === "hopper-crouch")).toBe(true);
    const from = { x: hopper!.x, y: hopper!.y };
    runUntil(state, () => hopper!.state === "leaping", 1);
    expect(hopper!.stateTicks).toBe(0);
    const far = Math.hypot(hopper!.toX - from.x, hopper!.toY - from.y);
    expect(far).toBeGreaterThan(leap.least * 0.5);
    expect(leapSeconds(hopper!)).toBeGreaterThanOrEqual(leap.leastSeconds);
    expect(leapSeconds(hopper!)).toBeLessThanOrEqual(leap.mostSeconds);
    runFor(state, leapSeconds(hopper!) / 2);
    const there = Math.hypot(hopper!.x - from.x, hopper!.y - from.y);
    expect(there).toBeGreaterThan(far * 0.3);
    expect(there).toBeLessThan(far * 0.7);
    // High in the arc, it is over Seven.
    expect(heightOfHopper(hopper!)).toBeGreaterThan(0.9);
    expect(isOverSeven(hopper!)).toBe(true);
    expect(simOf("froghopper").harmless?.(hopper!)).toBe(true);
    expect(simOf("froghopper").botIgnores!(hopper!)).toBe(true);
    const landed = runUntil(state, () => hopper!.state === "landing", 1);
    expect(landed.some((event) => event.type === "hopper-land")).toBe(true);
    expect(heightOfHopper(hopper!)).toBe(0);
    expect(isOverSeven(hopper!)).toBe(false);
    expect(hopper!.x).toBe(hopper!.toX);
  });

  test("a usual leap has no line for the bot: only a pounce has", () => {
    const state = sitting(1);
    const [hopper] = hoppersOf(state);
    expect(lineOfHopper(hopper!)).toBeNull();
    runUntil(state, () => hopper!.state === "leaping", 4);
    expect(lineOfHopper(hopper!)).toBeNull();
    expect(pounceGoal(hopper!)).toBeNull();
  });
});

describe("the foam", () => {
  test("its old place keeps a ball of foam: it stops stones, and it bursts after some seconds", () => {
    const state = sitting(1);
    const [hopper] = hoppersOf(state);
    runUntil(state, () => hopper!.state === "crouching", 4);
    const place = { x: hopper!.x, y: hopper!.y };
    const puffed = runUntil(state, () => hopper!.state === "leaping", 1);
    expect(puffed.some((event) => event.type === "foam-puff")).toBe(true);
    runFor(state, FOAM.growSeconds);
    const [ball] = foamsOf(state);
    expect(ball).toMatchObject(place);
    expect(ball!.radius).toBeCloseTo(FOAM.radius);
    // A stone that flies into it is gone.
    const events: SimEvent[] = [];
    state.seeds = [stoneAt(place.x, place.y - 10)];
    seedHits(state, events);
    expect(state.seeds).toHaveLength(0);
    expect(events.some((event) => event.type === "foam-catch")).toBe(true);
    const [first] = state.attacks.froghopper.foams;
    const gone = () => !state.attacks.froghopper.foams.includes(first!);
    const burst = runUntil(state, gone, FOAM.seconds);
    expect(burst.some((event) => event.type === "foam-burst" && event.x === place.x)).toBe(true);
  });

  test("a ball swells at its start and shrinks a little before it bursts", () => {
    expect(foamRadius(0)).toBeLessThan(FOAM.radius * 0.5);
    expect(foamRadius(ticksOf(FOAM.growSeconds))).toBeCloseTo(FOAM.radius);
    expect(foamRadius(ticksOf(FOAM.seconds) - 1)).toBeLessThan(FOAM.radius * 0.85);
  });

  test("a stone away from the foam flies on", () => {
    const state = sitting(1);
    state.attacks.froghopper.foams = [{ id: 1, x: 0, y: 0, ticks: 60 }];
    expect(catchInFoam(state, { x: 300, y: 0, radius: 7 }, [])).toBe(false);
    expect(catchInFoam(state, { x: 30, y: 0, radius: 7 }, [])).toBe(true);
  });
});

describe("the attacks", () => {
  test("now and then one pounces at the place of Seven: its goal shows while it crouches", () => {
    const state = sitting(3, { pounces: true });
    state.attacks.froghopper.pounceTicks = 0;
    const events = runUntil(state, () => hoppersOf(state).some((hopper) => hopper.pounce), 4);
    expect(events.some((event) => event.type === "hopper-crouch" && event.pounce)).toBe(true);
    const hopper = hoppersOf(state).find((one) => one.pounce)!;
    expect(hopper.toX).toBeCloseTo(state.player.x, 0);
    expect(hopper.toY).toBeCloseTo(Math.max(state.player.y, pounce.lowest), 0);
    expect(pounceGoal(hopper)).toEqual({ x: hopper.toX, y: hopper.toY });
    expect(lineOfHopper(hopper)).not.toBeNull();
    expect(state.attacks.froghopper.pounceTicks).toBeGreaterThan(ticksOf(pounce.everySeconds) - 3);
    runUntil(state, () => hopper.state === "landing", 2);
    expect(simOf("froghopper").botKeep?.(hopper)).toBe(FROGHOPPER.radius + 80);
    expect(pounceGoal(hopper)).toBeNull();
    runUntil(state, () => hopper.state === "sitting", 1);
    expect(hopper.pounce).toBe(false);
    expect(simOf("froghopper").botKeep?.(hopper)).toBeNull();
  });

  test("a pounce never goes lower than its lowest point", () => {
    const state = sitting(2, { pounces: true });
    state.player.y = -440;
    state.attacks.froghopper.pounceTicks = 0;
    runUntil(state, () => hoppersOf(state).some((hopper) => hopper.pounce), 4);
    expect(hoppersOf(state).find((one) => one.pounce)!.toY).toBe(pounce.lowest);
  });

  test("while they sit, some spit a blob of foam at Seven", () => {
    const state = sitting(4);
    state.drops = [];
    const events = runUntil(state, () => state.drops.length > 0, 10);
    expect(events.some((event) => event.type === "hopper-spit")).toBe(true);
    const [drop] = state.drops;
    expect(Math.hypot(drop!.speedX, drop!.speedY)).toBeCloseTo(FROGHOPPER.spit.speed);
    expect(drop!.radius).toBe(FROGHOPPER.spit.radius);
  });

  test("a large group does not spit more than a small one", () => {
    const spits = (many: number) => {
      const state = game(many);
      runFor(state, 10);
      return runFor(state, 12).filter((event) => event.type === "hopper-spit").length;
    };
    expect(spits(18)).toBeLessThan(spits(6) * 2);
  });

  test("they stay in their area, also near the edge of the field", () => {
    const state = createState(2, { froghoppers: { count: 6, top: 60 } });
    state.player.immortal = true;
    state.attacks.froghopper.pounceTicks = Infinity;
    runFor(state, 12);
    for (const hopper of hoppersOf(state)) {
      expect(Math.abs(hopper.toX)).toBeLessThanOrEqual(leap.area.x);
      expect(hopper.toY).toBeLessThanOrEqual(60);
      expect(hopper.toY).toBeGreaterThanOrEqual(leap.area.lowest);
    }
  });
});
