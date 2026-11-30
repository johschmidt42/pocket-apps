import { describe, expect, test } from "vitest";
import { CARPENTER } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { placeOf } from "./ants.ts";
import { wakeCarpenter } from "./carpenters.ts";
import { ABOVE_FIELD } from "./enemy-helpers.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Carpenter, type GameState } from "./state.ts";
import { step } from "./step.ts";

const BLOCK = WAVES.carpenters.carpenters!;

const carpentersOf = (state: GameState): Carpenter[] =>
  state.enemies.filter((enemy): enemy is Carpenter => enemy.kind === "carpenter");

/** Runs until `done` is true. Fails after `mostSeconds`. */
function runUntil(state: GameState, done: () => boolean, mostSeconds = 30): void {
  for (let tick = 0; tick < mostSeconds * TICKS_PER_SECOND; tick++) {
    if (done()) return;
    step(state, NO_INPUT);
  }
  throw new Error(`Not done after ${String(mostSeconds)} seconds.`);
}

/** A game with the wave of carpenter ants, all in their places. Nothing can hurt Seven. */
function inPlace(): GameState {
  const state = createState(1, WAVES.carpenters);
  state.player.immortal = true;
  runUntil(state, () => carpentersOf(state).every((carpenter) => carpenter.state === "formation"));
  return state;
}

describe("the carpenter ants", () => {
  test("fly in from the two top corners into their own block, larger and tougher than the flying ants", () => {
    const state = createState(1, WAVES.carpenters);
    const carpenters = carpentersOf(state);
    expect(carpenters).toHaveLength(BLOCK.columns * BLOCK.rows);
    expect(state.enemies).toHaveLength(carpenters.length);
    expect(carpenters.every((carpenter) => carpenter.hitPoints === CARPENTER.hitPoints)).toBe(true);
    expect(new Set(carpenters.map((carpenter) => carpenter.side))).toEqual(new Set([-1, 1]));

    runUntil(state, () =>
      carpentersOf(state).every((carpenter) => carpenter.state === "formation"),
    );
    for (const carpenter of carpentersOf(state)) {
      // The sim counts the tick after the moves.
      const place = placeOf(BLOCK, carpenter, state.tick - 1);
      expect(carpenter.x).toBeCloseTo(place.x, 5);
      expect(carpenter.y).toBeCloseTo(place.y, 5);
    }
  });

  test("a hit wakes a carpenter ant: it opens its jaws, aims at Seven, dives at him and comes back to its place", () => {
    const state = inPlace();
    const carpenter = carpentersOf(state)[0]!;
    state.player.x = 300;
    hurt(state, carpenter, 1, []);
    expect(carpenter.state).toBe("rage");
    // It aims at Seven while it rages.
    expect(Math.sign(carpenter.aimX)).toBe(Math.sign(state.player.x - carpenter.x));
    expect(carpenter.aimY).toBeLessThan(0);

    runUntil(state, () => carpenter.state === "diving", CARPENTER.rageSeconds + 0.1);
    const aim = { x: carpenter.aimX, y: carpenter.aimY };
    const start = { x: carpenter.x, y: carpenter.y };
    step(state, NO_INPUT);
    // In the dive, it flies in a straight line: its direction is fixed.
    expect(carpenter.aimX).toBe(aim.x);
    expect(carpenter.x - start.x).toBeCloseTo((aim.x * CARPENTER.diveSpeed) / TICKS_PER_SECOND, 5);

    runUntil(state, () => carpenter.state === "returning", 3);
    expect(carpenter.y).toBe(ABOVE_FIELD);
    runUntil(state, () => carpenter.state === "formation", CARPENTER.returnSeconds + 0.1);
    const place = placeOf(BLOCK, carpenter, state.tick - 1);
    expect(carpenter.y).toBeCloseTo(place.y, 5);
  });

  test("only a few carpenter ants dive at the same time, and a dead one or one on its way does not wake", () => {
    const state = inPlace();
    const carpenters = carpentersOf(state);
    for (const carpenter of carpenters) wakeCarpenter(state, carpenter);
    expect(carpenters.filter((carpenter) => carpenter.state === "rage")).toHaveLength(
      CARPENTER.mostDiving,
    );
    // One in its rage does not start again.
    const raging = carpenters[0]!;
    runUntil(state, () => raging.stateTicks > 10, 1);
    wakeCarpenter(state, raging);
    expect(raging.stateTicks).toBeGreaterThan(10);

    const fresh = inPlace();
    const dead = carpentersOf(fresh)[0]!;
    dead.hitPoints = 0;
    wakeCarpenter(fresh, dead);
    expect(dead.state).toBe("formation");
    const entering = createState(1, WAVES.carpenters);
    const first = carpentersOf(entering)[0]!;
    wakeCarpenter(entering, first);
    expect(first.state).toBe("waiting");
  });

  test("a carpenter ant in its place also dives now and then on its own", () => {
    const state = inPlace();
    runUntil(state, () => carpentersOf(state).some((carpenter) => carpenter.state === "rage"), 20);
    expect(state.enemies.every((enemy) => enemy.hitPoints === CARPENTER.hitPoints)).toBe(true);
  });

  test("a carpenter ant in its place spits a drop as a flying ant, and a hit in its spit wakes it", () => {
    const state = inPlace();
    runUntil(state, () => state.drops.length > 0, 20);
    const spitter = carpentersOf(state).find((carpenter) => carpenter.state === "spitting")!;
    const [drop] = state.drops;
    // The drop leaves under its head and falls straight down.
    expect(drop!.x).toBeCloseTo(spitter.x, 5);
    expect(drop!.y).toBeLessThan(spitter.y);
    expect(drop!.speedX).toBe(0);
    expect(drop!.speedY).toBeLessThan(0);

    hurt(state, spitter, 1, []);
    expect(spitter.state).toBe("rage");
  });

  test("needs more hits than a flying ant", () => {
    const state = inPlace();
    const carpenter = carpentersOf(state)[0]!;
    expect(hurt(state, carpenter, 8, [])).toBe(false);
    expect(hurt(state, carpenter, CARPENTER.hitPoints - 8, [])).toBe(true);
  });
});
