import { describe, expect, test } from "vitest";
import { WOODLOUSE, WOODLOUSE_ENTRIES, type WoodlouseEntry } from "../content/crawlers.ts";
import { CELLAR_LAMPS } from "../content/lamps.ts";
import { WAVES, withCrawlers, type Wave } from "../content/waves.ts";
import { ignite, stick } from "./core-effects.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { lineOf, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import { createState, type GameState, type Woodlouse } from "./state.ts";
import { runUntil } from "./testing.ts";
import { laneOf, setRolling } from "./woodlice.ts";
import { clashDamage, woodlouseClashes } from "./woodlouse-balls.ts";

const liceOf = (state: GameState): Woodlouse[] =>
  state.enemies.filter((enemy): enemy is Woodlouse => enemy.kind === "woodlouse");

const waveOf = (entry: WoodlouseEntry, count = 26): Wave =>
  withCrawlers({ woodlice: { count, top: 350 } }, { woodlice: entry });

/** A game in which nothing can hurt Seven and no woodlouse attacks. */
function quiet(wave: Wave): GameState {
  const state = createState(1, wave);
  state.player.immortal = true;
  state.attacks.woodlouse.ticks = Infinity;
  return state;
}

/** Some woodlice at these places, each in this state. */
function table(
  places: [x: number, y: number][],
  now: Woodlouse["state"] = "resting",
): { state: GameState; lice: Woodlouse[] } {
  const state = quiet(waveOf("caravans", places.length));
  const lice = liceOf(state);
  lice.forEach((louse, index) => {
    const [x = 0, y = 0] = places[index] ?? [];
    Object.assign(louse, { x, y, prevX: x, prevY: y, state: now, restTicks: ticksOf(60) });
  });
  return { state, lice };
}

/** A stone with this damage hits the woodlouse from this place. */
function shoot(state: GameState, louse: Woodlouse, dx: number, dy = -25, damage = 24): SimEvent[] {
  const events: SimEvent[] = [];
  simOf("woodlouse").push!(louse, { x: louse.x + dx, y: louse.y + dy }, damage, events);
  hurt(state, louse, damage, events);
  return events;
}

const still = (state: GameState) => () => liceOf(state).every((louse) => louse.speedX === 0);

describe("the ways in of the woodlice", () => {
  test("the triangle of 15 balls rolls in, stands with its tip to Seven, and unrolls", () => {
    const state = quiet(waveOf("rack", 15));
    const events = runUntil(state, () => liceOf(state).every((l) => l.state === "resting"), 4);
    // It stops as one piece: no ball touches another one.
    expect(events.filter(({ type }) => type === "woodlouse-clack")).toHaveLength(0);
    const rows = new Set(liceOf(state).map(({ y }) => Math.round(y / 10)));
    expect(rows.size).toBe(5);
    expect(Math.min(...liceOf(state).map(({ y }) => y))).toBeCloseTo(WOODLOUSE.entry.tip, -1);
    const opened = runUntil(state, () => liceOf(state).every((l) => l.state === "walking"), 5);
    expect(opened.filter(({ type }) => type === "woodlouse-open")).toHaveLength(15);
  });

  test("a pale ball breaks the triangle, and hurts nobody", () => {
    const state = quiet(waveOf("break", 16));
    expect(liceOf(state).filter(({ pale }) => pale)).toHaveLength(1);
    const events = runUntil(state, () => state.tick > ticksOf(5), 6);
    expect(events.some(({ type }) => type === "woodlouse-tick")).toBe(true);
    expect(liceOf(state).every(({ hitPoints }) => hitPoints === WOODLOUSE.hitPoints)).toBe(true);
    const wide = liceOf(state).map(({ x }) => x);
    expect(Math.max(...wide) - Math.min(...wide)).toBeGreaterThan(400);
  });

  test("rows of balls come by turns from the left and from the right", () => {
    const state = quiet(waveOf("rows", 14));
    const sides = liceOf(state).map(({ x }) => Math.sign(x));
    expect(sides.slice(0, 7).every((side) => side === sides[0])).toBe(true);
    expect(sides[7]).toBe(-sides[0]!);
    runUntil(state, () => liceOf(state).every((l) => l.state === "resting"), 5);
    expect(liceOf(state).every(({ x }) => Math.abs(x) < 400)).toBe(true);
  });

  test.each(WOODLOUSE_ENTRIES)("all of them come into the field: %s", (entry) => {
    const state = quiet(waveOf(entry));
    expect(liceOf(state)).toHaveLength(26);
    runUntil(state, () => liceOf(state).every(({ state: s }) => s !== "waiting"), 12);
    expect(liceOf(state).every(({ y }) => y > -60)).toBe(true);
  });

  test("a small wave is one triangle", () => {
    const state = quiet(waveOf("mixed", 6));
    expect(liceOf(state).every(({ speedY }) => speedY < 0)).toBe(true);
  });
});

describe("the march of the woodlice", () => {
  test("they walk one behind the other along the lanes, and come down and up again", () => {
    const state = quiet(waveOf("caravans", 5));
    runUntil(state, () => state.tick > ticksOf(9), 10);
    const [first, second] = liceOf(state);
    const gap = Math.hypot(first!.x - second!.x, first!.y - second!.y);
    expect(gap).toBeGreaterThan(30);
    const group = state.wave.woodlice!;
    expect(laneOf(group, 0, 1).y).toBe(group.top - 120);
    expect(laneOf(group, 0, 0).x).toBe(-laneOf(group, 0, 1).x);
  });

  test("a line walks around the pools of light", () => {
    const state = quiet({ ...waveOf("caravans", 8), lamps: CELLAR_LAMPS.coal });
    let nearest = Infinity;
    runUntil(
      state,
      () => {
        for (const louse of liceOf(state))
          for (const lamp of state.lamps)
            nearest = Math.min(nearest, Math.hypot(louse.x - lamp.x, louse.y - lamp.y));
        return state.tick > ticksOf(14);
      },
      15,
    );
    expect(nearest).toBeGreaterThan(40);
  });

  test("one that came too low goes up again: Seven shoots only up", () => {
    const { state, lice } = table([[0, -150]], "walking");
    runUntil(state, () => lice[0]!.y > 0, 4);
    expect(lice[0]!.y).toBeGreaterThan(0);
  });
});

describe("the billiards of the woodlice", () => {
  test("a hit rolls it up, and it rolls away from the side on which the stone hit it", () => {
    const { state, lice } = table([[0, 100]], "walking");
    const events = shoot(state, lice[0]!, -12);
    expect(events.map(({ type }) => type)).toEqual([
      "woodlouse-curl",
      "woodlouse-push",
      "enemy-hit",
    ]);
    expect(lice[0]!.state).toBe("rolling");
    expect(lice[0]!.speedX).toBeGreaterThan(0);
    expect(lice[0]!.speedY).toBeGreaterThan(0);
  });

  test("a blast from the side pushes it straight away, also when it is exactly at its place", () => {
    const { state, lice } = table([[0, 100]]);
    shoot(state, lice[0]!, 60, 0);
    expect(lice[0]!.speedX).toBeLessThan(0);
    expect(lice[0]!.speedY).toBeCloseTo(0);
    Object.assign(lice[0]!, { speedX: 0 });
    shoot(state, lice[0]!, 0, 0);
    expect(lice[0]!.speedY).toBeGreaterThan(0);
  });

  test("it gets slower, rests, looks out, unrolls and walks on", () => {
    const { state, lice } = table([[0, 0]]);
    shoot(state, lice[0]!, -20);
    const seen: string[] = [];
    runUntil(
      state,
      () => {
        if (seen.at(-1) !== lice[0]!.state) seen.push(lice[0]!.state);
        return lice[0]!.state === "walking";
      },
      9,
    );
    expect(seen).toEqual(["rolling", "resting", "opening", "walking"]);
  });

  test("it bounces off the sides and the top, and no ball is too fast", () => {
    const { state, lice } = table([[700, 380]]);
    setRolling(lice[0]!, { x: 5000, y: 5000 });
    expect(Math.hypot(lice[0]!.speedX, lice[0]!.speedY)).toBeCloseTo(WOODLOUSE.ball.fastest);
    runUntil(state, () => lice[0]!.speedX < 0 && lice[0]!.speedY < 0, 1);
    expect(lice[0]!.x).toBeLessThanOrEqual(800);
  });

  test("a ball that Seven set off knocks the next one away, and both lose hit points", () => {
    const { state, lice } = table([
      [0, 0],
      [0, 70],
    ]);
    shoot(state, lice[0]!, 0);
    const before = lice[0]!.hitPoints;
    const events = runUntil(state, () => lice[1]!.state === "rolling", 1);
    const clack = events.find((event) => event.type === "woodlouse-clack");
    expect(clack).toMatchObject({ count: 1, chain: 1, grains: 0 });
    expect(lice[0]!.hitPoints).toBeLessThan(before);
    expect(lice[1]!.hitPoints).toBeLessThan(WOODLOUSE.hitPoints);
    expect(lice[1]!.speedY).toBeGreaterThan(lice[0]!.speedY);
  });

  test("balls that Seven did not set off only touch", () => {
    const { state, lice } = table([
      [0, 0],
      [60, 0],
    ]);
    setRolling(lice[0]!, { x: 400, y: 0 });
    const events = runUntil(state, () => lice[1]!.state === "rolling", 1);
    expect(events.some(({ type }) => type === "woodlouse-tick")).toBe(true);
    expect(lice[1]!.hitPoints).toBe(WOODLOUSE.hitPoints);
    expect(clashDamage(10)).toBe(0);
    expect(clashDamage(2000)).toBe(WOODLOUSE.clash.damage);
  });

  test("the clashes count as one chain, a long chain gives pollen, and then it ends", () => {
    const { state, lice } = table(
      Array.from({ length: 8 }, (_, index): [number, number] => [index * 43 - 150, 100]),
    );
    for (const louse of lice) louse.hitPoints = 5000;
    Object.assign(lice[0]!, { struck: true });
    setRolling(lice[0]!, { x: 700, y: 0 });
    const events = runUntil(state, () => state.attacks.woodlouse.chain >= 7, 2);
    const clacks = events.filter((event) => event.type === "woodlouse-clack");
    expect(clacks.map(({ count }) => count).slice(0, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(new Set(clacks.map(({ chain }) => chain)).size).toBe(1);
    expect(clacks[5]!.grains).toBe(WOODLOUSE.chain.pollen[0]!.grains);
    runUntil(state, still(state), 9);
    runUntil(state, () => state.attacks.woodlouse.chain === 0, 2);
    expect(state.attacks.woodlouse.chain).toBe(0);
  });

  test("a level that has no pollen left gives none for a chain", () => {
    const { state, lice } = table([
      [0, 0],
      [0, 40],
    ]);
    Object.assign(state.round, { budget: 1 });
    Object.assign(state.attacks.woodlouse, { chain: 5, chainTicks: 60, chains: 1 });
    Object.assign(lice[0]!, { struck: true });
    setRolling(lice[0]!, { x: 0, y: 500 });
    const events: SimEvent[] = [];
    woodlouseClashes(state, events);
    expect(events).toContainEqual(
      expect.objectContaining({ type: "woodlouse-clack", count: 6, grains: 0 }),
    );
  });

  test("with resin, two balls stick together and roll on as one", () => {
    const { state, lice } = table([
      [0, 0],
      [41, 0],
    ]);
    stick(state, lice[0]!);
    Object.assign(lice[0]!, { struck: true });
    setRolling(lice[0]!, { x: 500, y: 0 });
    woodlouseClashes(state, []);
    expect(lice[0]!.speedX).toBeCloseTo(lice[1]!.speedX);
    expect(state.sticky.map(({ id }) => id)).toContain(lice[1]!.id);
  });

  test("a burning ball sets the next one on fire", () => {
    const { state, lice } = table([
      [0, 0],
      [41, 0],
    ]);
    ignite(state, lice[0]!, 20);
    Object.assign(lice[0]!, { struck: true });
    setRolling(lice[0]!, { x: 500, y: 0 });
    woodlouseClashes(state, []);
    expect(state.burns.map(({ id }) => id)).toContain(lice[1]!.id);
  });

  test("a clash can kill, and a dead ball is gone", () => {
    const { state, lice } = table([
      [0, 0],
      [0, 0],
      [0, 41],
    ]);
    for (const louse of lice) louse.hitPoints = 1;
    Object.assign(lice[0]!, { struck: true });
    setRolling(lice[0]!, { x: 500, y: 0 });
    woodlouseClashes(state, []);
    expect(liceOf(state).length).toBeLessThan(3);
  });

  test("a ball hurts another kind of enemy too, and bounces off it", () => {
    const { state, lice } = table([[0, 0]]);
    const other = createState(1, { ants: WAVES.ants.ants! }).enemies[0]!;
    Object.assign(other, { id: 99, x: 0, y: 40, state: "formation", hitPoints: 500 });
    state.enemies.push(other);
    Object.assign(lice[0]!, { struck: true });
    setRolling(lice[0]!, { x: 0, y: 500 });
    const events: SimEvent[] = [];
    woodlouseClashes(state, events);
    expect(other.hitPoints).toBeLessThan(500);
    expect(lice[0]!.speedY).toBeLessThan(0);
    // Not a second time at once. Then it kills a weak one.
    woodlouseClashes(state, events);
    expect(events.filter(({ type }) => type === "woodlouse-clack")).toHaveLength(1);
    Object.assign(other, { hitPoints: 1 });
    lice[0]!.hitList = [];
    setRolling(lice[0]!, { x: 0, y: 500 });
    woodlouseClashes(state, events);
    expect(state.enemies).toHaveLength(1);
  });
});

describe("the attack of the woodlice", () => {
  test("one rolls up, shakes, and rolls at the place of Seven without losing speed", () => {
    const { state, lice } = table([[200, 200]], "walking");
    lice[0]!.stateTicks = ticksOf(1);
    state.attacks.woodlouse.ticks = 1;
    runUntil(state, () => lice[0]!.state === "winding", 1);
    expect(lineOf(lice[0]!)).not.toBeNull();
    runUntil(state, () => lice[0]!.state === "rolling", 1);
    expect(lineOf(lice[0]!)).not.toBeNull();
    runUntil(state, () => lice[0]!.y < -300, 3);
    expect(Math.hypot(lice[0]!.speedX, lice[0]!.speedY)).toBeCloseTo(WOODLOUSE.attack.speed);
    // It rolls out at the bottom, and comes in at the top again.
    state.attacks.woodlouse.ticks = Infinity;
    runUntil(state, () => lice[0]!.state === "waiting", 2);
    expect(lice[0]!.y).toBeGreaterThan(450);
    runUntil(state, () => lice[0]!.state === "walking" && lice[0]!.y < 400, 4);
    expect(lineOf(lice[0]!)).toBeNull();
  });

  test("one stone sends it back up", () => {
    const { state, lice } = table([[0, 0]]);
    setRolling(lice[0]!, { x: 0, y: -WOODLOUSE.attack.speed });
    lice[0]!.bowling = true;
    shoot(state, lice[0]!, 0);
    expect(lice[0]!.speedY).toBeGreaterThan(0);
    expect(lice[0]!.bowling).toBe(false);
  });

  test("with nobody high enough over Seven, it waits; after the end of the game, none comes", () => {
    const { state, lice } = table([[0, -200]], "walking");
    state.attacks.woodlouse.ticks = 1;
    runUntil(state, () => state.attacks.woodlouse.ticks > 1, 1);
    expect(lice[0]!.state).toBe("walking");
    state.over = "lost";
    const { ticks } = state.attacks.woodlouse;
    simOf("woodlouse").startAttacks!(state, lice, state.wave.woodlice!, []);
    expect(state.attacks.woodlouse.ticks).toBe(ticks);
  });
});
