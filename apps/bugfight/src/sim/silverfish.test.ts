import { describe, expect, test } from "vitest";
import { CELLAR_LAMPS } from "../content/lamps.ts";
import { SILVERFISH } from "../content/lightfolk.ts";
import { WAVES } from "../content/waves.ts";
import { lightfolkZones } from "./bot-lightfolk.ts";
import { wrap } from "./cocoons.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import {
  columnNear,
  corner,
  flareAt,
  groundStep,
  lampLightAt,
  laneEnds,
  pointOfWay,
  rowNear,
  rowY,
  straight,
} from "./joints.ts";
import { flare } from "./lamps.ts";
import { headOf, shoalsOf } from "./shoals.ts";
import { createState, type GameState, type Shoal, type Silverfish } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const fishOf = (state: GameState): Silverfish[] =>
  state.enemies.filter((enemy): enemy is Silverfish => enemy.kind === "silverfish");

function game(place: "wine" | "garden" = "wine", seed = 1): GameState {
  const wave = WAVES.silverfish;
  const state = createState(seed, place === "wine" ? { ...wave, lamps: CELLAR_LAMPS.wine } : wave);
  state.player.immortal = true;
  return state;
}
const shoalsIn = (state: GameState, name: Shoal["state"]) =>
  state.attacks.silverfish.shoals.filter((shoal) => shoal.state === name);

/** Runs until a shoal warns in a lane of this axis. */
function untilWarning(state: GameState, axis: "x" | "y"): Shoal {
  const find = () => shoalsIn(state, "warning").find((shoal) => shoal.lane?.axis === axis);
  runUntil(state, () => find() !== undefined, 25);
  return find()!;
}

describe("the net of joints", () => {
  test("a row goes down with the ground, and the columns end at the edges", () => {
    expect(rowY(2, 0)).toBe(2 * SILVERFISH.cell.y);
    expect(rowY(2, 40)).toBe(2 * SILVERFISH.cell.y - 40);
    expect(rowNear(rowY(2, 40) + 20, 40)).toBe(2);
    expect(columnNear(170)).toBe(1);
    expect(columnNear(-9000)).toBe(-SILVERFISH.columns);
  });

  test("a way is straight, and a corner is a quarter of a circle", () => {
    const way = straight({ x: 0, y: 0 }, { x: 90, y: 0 });
    expect(way.at(-1)).toEqual({ x: 90, y: 0 });
    const turn = corner({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: -1 });
    const last = turn.at(-1)!;
    expect(last.x).toBeCloseTo(0);
    expect(last.y).toBeCloseTo(-SILVERFISH.corner);
    for (const { x, y } of turn)
      expect(Math.hypot(x + SILVERFISH.corner, y + SILVERFISH.corner)).toBeCloseTo(
        SILVERFISH.corner,
      );
    // From a column into a row.
    const other = corner({ x: 0, y: 0 }, { x: 0, y: -1 }, { x: 1, y: 0 });
    expect(other.at(-1)!.x).toBeCloseTo(SILVERFISH.corner);
  });

  test("a point of a way without points is the middle of the ground", () => {
    expect(pointOfWay({ trail: [] } as never, 5)).toMatchObject({ x: 0, y: 0 });
    expect(headOf({ trail: [] } as never)).toEqual({ x: 0, y: 0 });
  });

  test("a lane goes over the whole field", () => {
    const down = laneEnds({ axis: "x", at: 160, sign: -1 }, { x: 160, y: 300 }, 0);
    expect(down).toEqual({ from: { x: 160, y: 300 }, to: { x: 160, y: -FIELD.height / 2 } });
    const side = laneEnds({ axis: "y", at: -100, sign: 1 }, { x: 0, y: 0 }, 20);
    expect(side.from).toEqual({ x: -FIELD.width / 2, y: -120 });
    expect(side.to.x).toBe(FIELD.width / 2);
  });

  test("the ground stands still only in the arena of a boss", () => {
    expect(groundStep(game(), 1)).toBeGreaterThan(0);
    const arena = createState(1, { lamps: { ...CELLAR_LAMPS.wine, places: [] } });
    expect(groundStep(arena, 1)).toBe(0);
  });
});

describe("the shoals", () => {
  test("the fish swim one behind the other on the lines of the net, over Seven", () => {
    const state = game();
    state.attacks.silverfish.ticks = 1e6;
    runFor(state, 2.5);
    expect(state.attacks.silverfish.shoals).toHaveLength(shoalsOf({ count: 10 }));
    for (let round = 0; round < 12; round++) {
      runFor(state, 0.25);
      for (const fish of fishOf(state)) {
        const { drift } = state.attacks.silverfish;
        const off = (value: number, cell: number) =>
          Math.abs(value - Math.round(value / cell) * cell);
        const aside = Math.min(
          off(fish.x, SILVERFISH.cell.x),
          off(fish.y + drift, SILVERFISH.cell.y),
        );
        // On a line of the net, or on a round corner between two lines.
        expect(aside).toBeLessThan(SILVERFISH.corner * 0.35);
      }
    }
    const [shoal] = state.attacks.silverfish.shoals;
    const own = fishOf(state).filter((fish) => fish.shoal === shoal!.number);
    expect(own.map(({ at }) => Math.round(shoal!.crawled - at))).toEqual(
      own.map((_, index) => index * SILVERFISH.gap),
    );
  });

  test("a shoal warns in a column near Seven, then it rushes down the whole lane and hides", () => {
    const state = game();
    const shoal = untilWarning(state, "x");
    expect(Math.abs(shoal.lane!.at - state.player.x)).toBeLessThanOrEqual(190);
    const head = headOf(shoal);
    const warned = runUntil(state, () => shoal.state !== "warning", 2);
    expect(Math.abs(headOf(shoal).x - head.x)).toBeLessThan(4);
    expect(warned.some(({ type }) => type === "silverfish-rush")).toBe(true);
    runUntil(state, () => shoal.state !== "rushing", 5);
    expect(shoal.state).toBe("hidden");
    expect(shoal.lane).toBeNull();
    for (const fish of fishOf(state).filter((one) => one.shoal === shoal.number))
      expect(simOf("silverfish").botIgnores!(fish as never)).toBe(true);
  });

  test("a shoal comes back through the row of Seven from the farther side", () => {
    const state = game();
    state.player.x = 400;
    const shoal = untilWarning(state, "y");
    expect(shoal.lane!.sign).toBe(1);
    expect(headOf(shoal).x).toBeLessThan(-FIELD.width / 2);
    const row = shoal.lane!.at - state.attacks.silverfish.drift;
    expect(Math.abs(row - state.player.y)).toBeLessThan(SILVERFISH.cell.y);
    // It runs through the whole field, and hides only at the far side.
    runUntil(state, () => shoal.state === "rushing", 2);
    runUntil(state, () => shoal.state === "hidden", 6);
    expect(headOf(shoal).x).toBeGreaterThan(FIELD.width / 2);
  });

  test("the bot keeps out of the lane until the shoal has passed", () => {
    const state = game();
    const shoal = untilWarning(state, "x");
    const inLane = () =>
      lightfolkZones(state).filter(({ x }) => Math.abs(x - shoal.lane!.at) < 1).length;
    expect(inLane()).toBeGreaterThan(5);
    runUntil(state, () => shoal.state === "rushing", 2);
    state.player.y = 300;
    for (const fish of fishOf(state)) if (fish.shoal === shoal.number) fish.y = -200;
    expect(inLane()).toBe(0);
    const row = untilWarning(game("wine", 2), "y");
    expect(row.lane!.axis).toBe("y");
  });

  test("the bot keeps out of a row too", () => {
    const state = game();
    untilWarning(state, "y");
    const zones = lightfolkZones(state);
    expect(new Set(zones.map(({ x }) => x)).size).toBeGreaterThan(5);
  });
});

describe("the light", () => {
  test("a flare drives a shoal away, also out of its warning", () => {
    const state = game();
    const shoal = untilWarning(state, "x");
    const head = headOf(shoal);
    const { drift } = state.attacks.silverfish;
    const lamp = state.lamps[0]!;
    Object.assign(lamp, { x: head.x + 60, y: head.y - drift, flareTicks: 0, restTicks: 0 });
    flare(lamp, []);
    const events = runUntil(state, () => shoal.state === "fleeing", 1);
    expect(events.some(({ type }) => type === "silverfish-flee")).toBe(true);
    expect(shoal.lane).toBeNull();
    runFor(state, 1.2);
    const now = headOf(shoal);
    const far = Math.hypot(now.x - lamp.x, now.y - state.attacks.silverfish.drift - lamp.y);
    expect(far).toBeGreaterThan(200);
    expect(flareAt(state, { x: lamp.x, y: lamp.y })).toBe(1);
  });

  test("a flare in the lane is a shield: the shoal turns off at the crossing before it", () => {
    const state = game();
    const shoal = untilWarning(state, "x");
    runUntil(state, () => shoal.state === "rushing", 2);
    for (const lamp of state.lamps) Object.assign(lamp, { flareTicks: 0, restTicks: 0 });
    const lamp = state.lamps[0]!;
    Object.assign(lamp, { x: shoal.lane!.at, y: -200 });
    flare(lamp, []);
    const events = runUntil(state, () => shoal.state !== "rushing", 2);
    expect(shoal.state).toBe("fleeing");
    expect(events.some(({ type }) => type === "silverfish-flee")).toBe(true);
  });

  test("by day, there is no light to fear", () => {
    const state = game("garden");
    expect(lampLightAt(state, { x: 0, y: 0 })).toBe(0);
    const events = runFor(state, 6);
    expect(events.some(({ type }) => type === "silverfish-rush")).toBe(true);
    expect(events.some(({ type }) => type === "silverfish-flee")).toBe(false);
  });
});

describe("one silverfish", () => {
  test("loses its silver once, and its shoal gets slower", () => {
    const state = game();
    state.attacks.silverfish.ticks = 1e6;
    runFor(state, 3);
    const [fish] = fishOf(state);
    const shoal = state.attacks.silverfish.shoals.find(({ number }) => number === fish!.shoal)!;
    const speed = () => {
      const { crawled } = shoal;
      runFor(state, 0.25);
      return (shoal.crawled - crawled) * 4;
    };
    const fast = speed();
    expect(fast).toBeCloseTo(SILVERFISH.speed, -1);
    const events: SimEvent[] = [];
    hurt(state, fish!, 10, events);
    expect(fish!.dull).toBe(false);
    hurt(state, fish!, SILVERFISH.hitPoints * 0.5, events);
    hurt(state, fish!, 1, events);
    expect(fish!.dull).toBe(true);
    expect(events.filter(({ type }) => type === "silverfish-scales")).toHaveLength(1);
    expect(speed()).toBeLessThan(fast * 0.95);
  });

  test("its long body hurts and takes hits behind its middle too", () => {
    const state = game();
    runUntil(state, () => fishOf(state).some((fish) => fish.state === "swimming"), 3);
    const fish = fishOf(state).find((one) => one.state === "swimming")!;
    const [back] = simOf("silverfish").moreBodies!(fish);
    expect((back!.x - fish.x) * fish.aimX + (back!.y - fish.y) * fish.aimY).toBeLessThan(-20);
  });

  test("a fish that was in silk catches up with its shoal, and does not jump", () => {
    const state = game();
    state.attacks.silverfish.ticks = 1e6;
    runFor(state, 3);
    const fish = fishOf(state).find(({ behind }) => behind === SILVERFISH.gap)!;
    fish.at -= 60;
    const { at } = fish;
    runFor(state, 1 / TICKS_PER_SECOND);
    expect(fish.at - at).toBeCloseTo(10);
    wrap(state, fish);
    runFor(state, 0.5);
    expect(fish.state).toBe("swimming");
  });
});
