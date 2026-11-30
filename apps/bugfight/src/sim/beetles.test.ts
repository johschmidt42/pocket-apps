import { describe, expect, test } from "vitest";
import { BEETLE } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { platesOf, rowPlaceOf } from "./beetles.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { blastHits, gasHits, seedHits } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Beetle, type GameState } from "./state.ts";
import { step } from "./step.ts";

const beetlesOf = (state: GameState): Beetle[] =>
  state.enemies.filter((enemy): enemy is Beetle => enemy.kind === "beetle");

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

/** A game with the wave of beetles. Nothing can hurt Seven. */
function beetleGame(): GameState {
  const state = createState(1, WAVES.beetles);
  state.player.immortal = true;
  return state;
}

/** A stone that touches the beetle now, with this damage. */
function stoneOn(state: GameState, beetle: Beetle, damage: number): SimEvent[] {
  state.seeds.push({
    x: beetle.x,
    y: beetle.y,
    prevX: beetle.x,
    prevY: beetle.y,
    speedY: 0,
    radius: 7,
    damage,
  });
  const events: SimEvent[] = [];
  seedHits(state, events);
  return events;
}

describe("the rhinoceros beetles", () => {
  test("fly in from the top edge to their places in a row, with all plates of their armor", () => {
    const state = beetleGame();
    run(state, BEETLE.firstAttackSeconds - 0.1);
    const beetles = beetlesOf(state);
    expect(beetles.map((beetle) => beetle.state)).toEqual(["hovering", "hovering", "hovering"]);
    const xs = beetles.map((beetle) => beetle.x);
    expect(xs[0]).toBeLessThan(xs[1]!);
    expect(xs[1]).toBeLessThan(xs[2]!);
    for (const beetle of beetles) {
      expect(platesOf(beetle)).toBe(3);
      expect(beetle.y).toBeCloseTo(rowPlaceOf(state.wave.beetles!, beetle, state.tick).y, 0);
      // Its horn points at Seven, down.
      expect(beetle.aimY).toBeLessThan(0);
    }
  });

  test("ram one after the other to the place of Seven, are stuck for a moment, and climb back", () => {
    const state = beetleGame();
    state.player.x = 200;
    state.player.y = -250;
    runUntil(state, () => beetlesOf(state).some((beetle) => beetle.state === "warning"));
    const first = beetlesOf(state).find((beetle) => beetle.state === "warning")!;
    expect(first.slot).toBe(0);
    expect([first.targetX, first.targetY]).toEqual([200, -250]);
    const start = { x: first.x, y: first.y };
    // While it blinks, it holds still. Seven moves away: the target stays.
    state.player.x = -300;
    run(state, BEETLE.warnSeconds / 2);
    expect([first.x, first.y]).toEqual([start.x, start.y]);
    runUntil(state, () => first.state === "stuck", 4);
    expect([first.x, first.y]).toEqual([200, -250]);
    runUntil(state, () => first.state === "climbing", 2);
    runUntil(state, () => first.state === "hovering", 5);
  });

  test("attack in the order of the row", () => {
    const state = beetleGame();
    const slots: number[] = [];
    runUntil(
      state,
      () => {
        for (const beetle of beetlesOf(state)) {
          if (beetle.state === "warning" && beetle.stateTicks === 1) slots.push(beetle.slot);
        }
        return slots.length >= 4;
      },
      30,
    );
    expect(slots).toEqual([0, 1, 2, 0]);
  });

  test("lose a plate of armor for each part of the damage, and only then their body", () => {
    const state = beetleGame();
    run(state, BEETLE.firstAttackSeconds - 0.1);
    const beetle = beetlesOf(state)[0]!;
    // A part of the first plate: no plate breaks, and the body takes nothing.
    let events = stoneOn(state, beetle, BEETLE.plateArmor - 1);
    expect(events).toEqual([{ type: "enemy-hit", id: beetle.id }]);
    expect(platesOf(beetle)).toBe(3);
    events = stoneOn(state, beetle, 1);
    expect(events).toContainEqual({ type: "armor-broke", id: beetle.id, x: beetle.x, y: beetle.y });
    expect(platesOf(beetle)).toBe(2);
    stoneOn(state, beetle, 2 * BEETLE.plateArmor);
    expect(platesOf(beetle)).toBe(0);
    expect(beetle.hitPoints).toBe(BEETLE.hitPoints);
    // Without armor, the body takes the damage.
    stoneOn(state, beetle, 5);
    expect(beetle.hitPoints).toBe(BEETLE.hitPoints - 5);
    events = stoneOn(state, beetle, BEETLE.hitPoints);
    expect(state.enemies).not.toContain(beetle);
    expect(events.some((event) => event.type === "enemy-died")).toBe(true);
  });

  test("do not feel the gas while they have armor", () => {
    const state = beetleGame();
    run(state, BEETLE.firstAttackSeconds - 0.1);
    const beetle = beetlesOf(state)[0]!;
    const gas = () => {
      state.puffs = [
        {
          x: beetle.x,
          y: beetle.y,
          prevX: beetle.x,
          prevY: beetle.y,
          speedX: 0,
          speedY: 0,
          age: 0,
          life: 100,
          radius: 20,
          startRadius: 20,
          endRadius: 20,
          damage: 3,
          look: 0,
        },
      ];
      beetle.gasTicks = 0;
      gasHits(state, []);
    };
    gas();
    expect(beetle.armor).toBe(BEETLE.plates * BEETLE.plateArmor);
    expect(beetle.hitPoints).toBe(BEETLE.hitPoints);
    beetle.armor = 0;
    gas();
    expect(beetle.hitPoints).toBe(BEETLE.hitPoints - 3);
  });

  test("lose a plate in the burst of a caterpillar", () => {
    const state = beetleGame();
    run(state, BEETLE.firstAttackSeconds - 0.1);
    const beetle = beetlesOf(state)[0]!;
    beetle.armor = BEETLE.plateArmor + 5;
    state.blasts = [{ x: beetle.x + 50, y: beetle.y }];
    const events: SimEvent[] = [];
    blastHits(state, events);
    expect(platesOf(beetle)).toBe(1);
    expect(events).toContainEqual({ type: "armor-broke", id: beetle.id, x: beetle.x, y: beetle.y });
  });

  test("thrust much faster without their armor, and climb faster", () => {
    const moved = (armor: number, state: "ramming" | "climbing"): number => {
      const game = beetleGame();
      game.player.y = -FIELD.height / 2 + 60;
      runUntil(game, () => beetlesOf(game).some((beetle) => beetle.state === state), 20);
      const beetle = beetlesOf(game).find((one) => one.state === state)!;
      beetle.armor = armor;
      const start = { x: beetle.x, y: beetle.y };
      run(game, 0.1);
      return Math.hypot(beetle.x - start.x, beetle.y - start.y);
    };
    expect(moved(0, "ramming")).toBeCloseTo(BEETLE.thrustSpeed * 0.1, 0);
    expect(moved(BEETLE.plateArmor, "ramming")).toBeCloseTo(BEETLE.ramSpeed * 0.1, 0);
    expect(moved(0, "climbing")).toBeCloseTo(
      moved(BEETLE.plateArmor, "climbing") * BEETLE.angrySpeedUp,
      0,
    );
  });

  test("thrust three times in a burst when they are angry, each thrust short and aimed at Seven again", () => {
    const state = beetleGame();
    state.player.x = 0;
    state.player.y = -350;
    run(state, BEETLE.firstAttackSeconds - 0.2);
    for (const beetle of beetlesOf(state)) beetle.armor = 0;
    runUntil(state, () => beetlesOf(state).some((beetle) => beetle.state === "warning"));
    const angry = beetlesOf(state).find((beetle) => beetle.state === "warning")!;
    expect(angry.thrusts).toBe(BEETLE.angryThrusts);
    const starts: { x: number; y: number }[] = [];
    runUntil(
      state,
      () => {
        if (angry.state === "ramming" && angry.stateTicks === 1) {
          starts.push({ x: angry.prevX, y: angry.prevY });
          // Seven moves between the thrusts: each thrust aims at his new place.
          state.player.x += 120;
        }
        return angry.state === "stuck";
      },
      6,
    );
    expect(starts).toHaveLength(BEETLE.angryThrusts);
    // Each thrust is short: from one start to the next is at most the reach of a thrust.
    for (let index = 1; index < starts.length; index++) {
      const way = Math.hypot(
        starts[index]!.x - starts[index - 1]!.x,
        starts[index]!.y - starts[index - 1]!.y,
      );
      expect(way).toBeLessThanOrEqual(BEETLE.thrustReach + 1);
      expect(way).toBeGreaterThan(50);
    }
    // After the burst, it is dizzy for a shorter time.
    runUntil(state, () => angry.state === "climbing", BEETLE.angryStuckSeconds + 0.1);
  });

  test("do not attack after the end of the game", () => {
    const state = beetleGame();
    state.over = "lost";
    run(state, BEETLE.firstAttackSeconds + 1);
    expect(beetlesOf(state).some((beetle) => beetle.state === "warning")).toBe(false);
  });
});
