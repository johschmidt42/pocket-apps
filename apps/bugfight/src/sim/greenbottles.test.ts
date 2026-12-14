import { describe, expect, test } from "vitest";
import { EGG_CLUSTER, GREENBOTTLE } from "../content/flies.ts";
import { WAVES } from "../content/waves.ts";
import { clusterLine, isOnGround } from "./egg-clusters.ts";
import { columnsOf, greenbottleDamage } from "./greenbottles.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Eggcluster, type GameState, type Greenbottle } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const fliesOf = (state: GameState): Greenbottle[] =>
  state.enemies.filter((enemy): enemy is Greenbottle => enemy.kind === "greenbottle");
const eggsOf = (state: GameState): Eggcluster[] =>
  state.enemies.filter((enemy): enemy is Eggcluster => enemy.kind === "eggcluster");

function game(): GameState {
  const state = createState(1, WAVES.greenbottles);
  state.player.immortal = true;
  return state;
}

describe("the greenbottles", () => {
  test("dive in from the top, leave at a side, and cross the field in a line", () => {
    const state = game();
    expect(fliesOf(state)).toHaveLength(3);
    runUntil(state, () => fliesOf(state).every((fly) => fly.state === "entering"), 2);
    runUntil(state, () => fliesOf(state).every((fly) => fly.run === 1 && fly.x < 700), 8);
    const flies = fliesOf(state);
    expect(flies.every((fly) => fly.side === -1)).toBe(true);
    // One behind the other, on different heights.
    const places = flies.map((fly) => fly.x).toSorted((a, b) => a - b);
    expect(places[1]! - places[0]!).toBeCloseTo(GREENBOTTLE.lineGap, -1);
    expect(places[2]! - places[1]!).toBeCloseTo(GREENBOTTLE.lineGap, -1);
    expect(new Set(flies.map((fly) => fly.height)).size).toBe(3);
    // Then they come back from the other side, on other heights.
    const before = flies.map((fly) => fly.height);
    runUntil(state, () => fliesOf(state).every((fly) => fly.run === 2), 10);
    expect(fliesOf(state).every((fly) => fly.side === 1)).toBe(true);
    expect(fliesOf(state).map((fly) => fly.height)).not.toEqual(before);
  });

  test("share the columns of the carpet: one is over Seven, and the lanes are free", () => {
    const all = [0, 1, 2].flatMap((place) => columnsOf(40, place, 3, 1)).toSorted((a, b) => a - b);
    expect(all).toContain(40);
    all.slice(1).forEach((column, index) => {
      expect(column - all[index]!).toBeCloseTo(GREENBOTTLE.columnGap);
    });
    expect(columnsOf(40, 0, 3, -1)).toEqual(columnsOf(40, 0, 3, 1).reverse());
  });

  test("open the bomb bay before each drop: then a hit hurts more", () => {
    const state = game();
    runUntil(state, () => fliesOf(state).some((fly) => fly.state === "opening"), 8);
    const opening = fliesOf(state).find((fly) => fly.state === "opening")!;
    expect(greenbottleDamage(opening, 8)).toBe(8 * GREENBOTTLE.openDamage);
    expect(eggsOf(state)).toHaveLength(0);
    const events = runUntil(state, () => eggsOf(state).length > 0, 1);
    expect(events.some((event) => event.type === "egg-drop")).toBe(true);
    expect(opening.state).toBe("running");
    expect(greenbottleDamage(opening, 8)).toBe(8);
  });
});

describe("the egg clusters", () => {
  /** A game with one egg cluster, at this height. */
  function oneCluster(y: number): { state: GameState; egg: Eggcluster } {
    const state = game();
    runUntil(state, () => eggsOf(state).length > 0, 9);
    const egg = eggsOf(state)[0]!;
    Object.assign(egg, { x: 0, y, prevY: y });
    return { state, egg };
  }

  test("fall faster and faster, and burst on the ground into pieces that fly up", () => {
    const { state, egg } = oneCluster(0);
    const start = egg.fallSpeed;
    state.drops = [];
    runUntil(state, () => !state.enemies.includes(egg), 4);
    expect(egg.fallSpeed).toBeGreaterThan(start);
    expect(isOnGround(egg)).toBe(true);
    expect(state.drops.filter((drop) => Math.abs(drop.x) < 20)).toHaveLength(
      EGG_CLUSTER.pieces.length,
    );
    expect(state.drops.every((drop) => drop.speedY > 0)).toBe(true);
  });

  test("shot in the air, they burst early: the flies near them are hurt, and other clusters burst too", () => {
    const { state, egg } = oneCluster(300);
    const [near, far] = fliesOf(state);
    for (const fly of fliesOf(state)) fly.hitPoints = GREENBOTTLE.hitPoints;
    Object.assign(near!, { state: "running", x: 80, y: 300, height: 300, targets: [], side: 1 });
    Object.assign(far!, { state: "running", x: 600, y: 300, targets: [], side: 1 });
    const second: Eggcluster = { ...egg, id: 900, x: -90 };
    state.enemies.push(second);
    state.drops = [];
    hurt(state, egg, 99, []);
    state.enemies = state.enemies.filter((enemy) => enemy !== egg);
    expect(state.eggBursts).toHaveLength(1);
    const events = runUntil(state, () => state.eggBursts.length === 0, 1);
    expect(events.filter((event) => event.type === "egg-burst")).toHaveLength(2);
    expect(state.enemies).not.toContain(second);
    expect(near!.hitPoints).toBeLessThan(GREENBOTTLE.hitPoints);
    expect(far!.hitPoints).toBe(GREENBOTTLE.hitPoints);
    expect(state.drops).toHaveLength(0);
    // No burst: nothing happens.
    expect(step(state, NO_INPUT).some((event) => event.type === "egg-burst")).toBe(false);
  });

  test("the bot shoots them high up, and leaves the line of a low one", () => {
    const { egg } = oneCluster(300);
    expect(clusterLine(egg)).toBeNull();
    egg.y = 0;
    expect(clusterLine(egg)).toEqual({ x: 0, y: 0, aimX: 0, aimY: -1 });
  });
});
