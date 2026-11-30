import { describe, expect, test } from "vitest";
import { MOSQUITO } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { squadPlaceOf } from "./mosquitoes.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState, type Mosquito } from "./state.ts";
import { step } from "./step.ts";

const mosquitoesOf = (state: GameState): Mosquito[] =>
  state.enemies.filter((enemy): enemy is Mosquito => enemy.kind === "mosquito");

function run(state: GameState, seconds: number): void {
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) step(state, NO_INPUT);
}

/** Runs until `done` is true. Fails after `mostSeconds`. */
function runUntil(state: GameState, done: () => boolean, mostSeconds = 30): void {
  for (let tick = 0; tick < mostSeconds * TICKS_PER_SECOND; tick++) {
    if (done()) return;
    step(state, NO_INPUT);
  }
  throw new Error(`Not done after ${String(mostSeconds)} seconds.`);
}

/** A game with the wave of mosquitoes. Nothing can hurt Seven. */
function mosquitoGame(): GameState {
  const state = createState(1, WAVES.mosquitoes);
  state.player.immortal = true;
  return state;
}

/** The time until the last squad is at its place. */
const ENTRY_SECONDS =
  (WAVES.mosquitoes.mosquitoes!.squads - 1) * MOSQUITO.entryGapSeconds + MOSQUITO.entrySeconds;

describe("the waves of the demo", () => {
  test("have ants, mosquitoes, caterpillars, earwigs, beetles, or all of them", () => {
    const count = (state: GameState, kind: string) =>
      state.enemies.filter((enemy) => enemy.kind === kind).length;
    const ants = createState(1, WAVES.ants);
    expect([count(ants, "ant"), count(ants, "mosquito")]).toEqual([40, 0]);
    const mosquitoes = createState(1, WAVES.mosquitoes);
    expect([count(mosquitoes, "ant"), count(mosquitoes, "mosquito")]).toEqual([0, 16]);
    const caterpillars = createState(1, WAVES.caterpillars);
    expect(count(caterpillars, "caterpillar")).toBe(14);
    expect(caterpillars.enemies).toHaveLength(14);
    const earwigs = createState(1, WAVES.earwigs);
    expect(count(earwigs, "earwig")).toBe(6);
    expect(earwigs.enemies).toHaveLength(6);
    const all = createState(1, WAVES.all);
    const kinds = ["ant", "mosquito", "caterpillar", "earwig", "beetle", "bombardier"];
    expect(kinds.map((kind) => count(all, kind))).toEqual([30, 8, 8, 2, 1, 2]);
    expect(count(createState(1, WAVES.beetles), "beetle")).toBe(3);
    // Each enemy has its own number.
    expect(new Set(all.enemies.map((enemy) => enemy.id)).size).toBe(51);
  });
});

describe("the mosquitoes", () => {
  test("come in from the top edge, squad by squad, and float at their places", () => {
    const state = mosquitoGame();
    run(state, MOSQUITO.entrySeconds / 2);
    const states = new Set(mosquitoesOf(state).map((mosquito) => mosquito.state));
    expect(states).toEqual(new Set(["waiting", "entering"]));

    run(state, ENTRY_SECONDS - MOSQUITO.entrySeconds / 2 + 0.05);
    for (const mosquito of mosquitoesOf(state)) {
      // The first squad can already aim: the first attack comes before the last squad is at its place.
      expect(["hovering", "aiming"]).toContain(mosquito.state);
      const place = squadPlaceOf(state.wave.mosquitoes!, mosquito, state.tick - 1);
      expect(mosquito.x).toBeCloseTo(place.x);
      expect(mosquito.y).toBeCloseTo(place.y);
      // All are in the top half of the field and in the field.
      expect(mosquito.y).toBeGreaterThan(0);
      expect(Math.abs(mosquito.x)).toBeLessThan(FIELD.width / 2);
    }
  });

  test("point their sting down while they float, with a small swing", () => {
    const state = mosquitoGame();
    state.player.x = 500;
    run(state, ENTRY_SECONDS + 0.05);
    const floating = mosquitoesOf(state).filter((mosquito) => mosquito.state === "hovering");
    expect(floating.length).toBeGreaterThan(0);
    for (const mosquito of floating) {
      expect(Math.hypot(mosquito.aimX, mosquito.aimY)).toBeCloseTo(1);
      // Down, at most the swing to the side. Seven at the right does not matter.
      expect(Math.abs(Math.atan2(mosquito.aimX, -mosquito.aimY))).toBeLessThanOrEqual(
        MOSQUITO.swayAngle + 1e-9,
      );
    }
  });

  test("of one squad aim at Seven, blink, and sting in a straight line where Seven was", () => {
    const state = mosquitoGame();
    const squad = mosquitoesOf(state).filter((mosquito) => mosquito.squad === 0);
    const first = squad[0]!;
    runUntil(state, () => first.state === "aiming");
    // The whole squad attacks together. The other squads wait.
    expect(squad.every((mosquito) => mosquito.state === "aiming")).toBe(true);
    const others = mosquitoesOf(state).filter((mosquito) => mosquito.squad !== 0);
    expect(others.some((mosquito) => mosquito.state === "aiming")).toBe(false);

    // While it aims, its sting follows Seven. The first squad floats at the left: Seven goes farther left.
    state.player.x = -750;
    run(state, 0.2);
    expect(first.aimX).toBeLessThan(0);
    const dx = state.player.x - first.x;
    const dy = state.player.y - first.y;
    expect(first.aimX * dy - first.aimY * dx).toBeCloseTo(0, 0);

    runUntil(state, () => first.state === "warning");
    const aim = { x: first.aimX, y: first.aimY };
    const start = { x: first.x, y: first.y };
    // Now Seven moves, but the direction stays.
    state.player.x = 400;
    run(state, MOSQUITO.warnSeconds / 2);
    expect(first.aimX).toBe(aim.x);
    expect(first.x).toBe(start.x);

    runUntil(state, () => first.state === "diving");
    run(state, 0.1);
    // A straight line in the fixed direction, fast.
    const way = { x: first.x - start.x, y: first.y - start.y };
    expect(aim.x * way.y - aim.y * way.x).toBeCloseTo(0, 0);
    expect(Math.hypot(way.x, way.y)).toBeGreaterThan(MOSQUITO.diveSpeed * 0.1 - 1);
  });

  test("fly back from the top edge to their place after their attack", () => {
    const state = mosquitoGame();
    const first = mosquitoesOf(state)[0]!;
    runUntil(state, () => first.state === "diving");
    runUntil(state, () => first.state === "returning", 3);
    expect(first.y).toBeGreaterThan(FIELD.height / 2);
    runUntil(state, () => first.state === "hovering", MOSQUITO.entrySeconds + 0.1);
  });

  test("attack squad by squad, in turn", () => {
    const state = mosquitoGame();
    const order: number[] = [];
    for (let tick = 0; tick < 20 * TICKS_PER_SECOND; tick++) {
      step(state, NO_INPUT);
      for (const mosquito of mosquitoesOf(state)) {
        if (mosquito.state === "aiming" && mosquito.stateTicks === 1 && mosquito.slot === 0) {
          order.push(mosquito.squad);
        }
      }
    }
    expect(order.slice(0, 6)).toEqual([0, 1, 2, 3, 0, 1]);
  });

  test("let the next squad attack when a squad is not at its place", () => {
    const state = mosquitoGame();
    run(state, ENTRY_SECONDS + 0.05);
    // The first squad is still on its way back.
    for (const mosquito of mosquitoesOf(state)) {
      if (mosquito.squad === 0) {
        mosquito.state = "returning";
        mosquito.stateTicks = 0;
      }
    }
    runUntil(state, () => mosquitoesOf(state).some((mosquito) => mosquito.state === "aiming"));
    const aiming = mosquitoesOf(state).filter((mosquito) => mosquito.state === "aiming");
    expect(new Set(aiming.map((mosquito) => mosquito.squad))).toEqual(new Set([1]));
  });

  test("wait when no squad can attack, and start no attack after the end of the game", () => {
    const state = mosquitoGame();
    run(state, MOSQUITO.firstAttackSeconds - 0.5);
    for (const mosquito of mosquitoesOf(state)) {
      mosquito.state = "returning";
      mosquito.stateTicks = 0;
    }
    // No squad is at its place when the time of the first attack comes.
    run(state, 0.6);
    expect(mosquitoesOf(state).some((mosquito) => mosquito.state === "aiming")).toBe(false);
    // As soon as they are back, a squad attacks.
    runUntil(state, () => mosquitoesOf(state).some((mosquito) => mosquito.state === "aiming"));

    const over = mosquitoGame();
    over.over = "lost";
    run(over, MOSQUITO.firstAttackSeconds + 3);
    expect(mosquitoesOf(over).some((mosquito) => mosquito.state === "aiming")).toBe(false);
  });

  test("hurt Seven with their sting", () => {
    const state = createState(1, WAVES.mosquitoes);
    const first = mosquitoesOf(state)[0]!;
    runUntil(state, () => first.state === "diving");
    // Seven stays where the mosquitoes aim: they hit him.
    run(state, 1);
    expect(state.player.spots).toBeLessThan(7);
  });
});
