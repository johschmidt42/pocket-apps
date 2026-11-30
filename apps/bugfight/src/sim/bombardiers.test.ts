import { describe, expect, test } from "vitest";
import { BOMBARDIER } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { bombardierPlaceOf } from "./bombardiers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Bombardier, type GameState } from "./state.ts";
import { step } from "./step.ts";

const bombardiersOf = (state: GameState): Bombardier[] =>
  state.enemies.filter((enemy): enemy is Bombardier => enemy.kind === "bombardier");

function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    events.push(...step(state, NO_INPUT));
  }
  return events;
}

/** Runs until `done` is true. Fails after `mostSeconds`. Returns the events. */
function runUntil(state: GameState, done: () => boolean, mostSeconds = 30): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < mostSeconds * TICKS_PER_SECOND; tick++) {
    if (done()) return events;
    events.push(...step(state, NO_INPUT));
  }
  throw new Error(`Not done after ${String(mostSeconds)} seconds.`);
}

/** A game with the wave of bombardiers. Nothing can hurt Seven. */
function bombardierGame(): GameState {
  const state = createState(1, WAVES.bombardiers);
  state.player.immortal = true;
  return state;
}

/** The angle of a drop, in radians. */
const angleOf = (drop: { speedX: number; speedY: number }) => Math.atan2(drop.speedY, drop.speedX);

describe("the bombardier beetles", () => {
  test("fly in from the top edge to their places in a row, head down", () => {
    const state = bombardierGame();
    run(state, BOMBARDIER.entrySeconds + 3 * BOMBARDIER.entryGapSeconds + 0.05);
    const bombardiers = bombardiersOf(state);
    expect(bombardiers).toHaveLength(4);
    const hovering = bombardiers.filter((one) => one.state === "hovering");
    expect(hovering.length).toBeGreaterThanOrEqual(3);
    for (const one of hovering) {
      expect(one.y).toBeCloseTo(bombardierPlaceOf(state.wave.bombardiers!, one, state.tick).y, 0);
      // The tip of its back part points up: its head looks down.
      expect([one.aimX, one.aimY]).toEqual([0, 1]);
    }
    const xs = bombardiers.map((one) => one.x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  });

  test("turn their back to Seven, and shoot a fan of three hot drops at him with a bang", () => {
    const state = bombardierGame();
    state.player.x = 300;
    runUntil(state, () => bombardiersOf(state).some((one) => one.state === "aiming"));
    const shooter = bombardiersOf(state).find((one) => one.state === "aiming")!;
    expect(shooter.slot).toBe(0);
    const events = runUntil(state, () => shooter.state === "recoiling", 2);
    // The tip points at Seven.
    const toSeven = Math.atan2(state.player.y - shooter.y, state.player.x - shooter.x);
    expect(Math.atan2(shooter.aimY, shooter.aimX)).toBeCloseTo(toSeven, 1);
    const bang = events.find((event) => event.type === "bombard");
    expect(bang).toBeDefined();
    expect(state.drops).toHaveLength(BOMBARDIER.shots);
    const angles = state.drops.map(angleOf).sort((a, b) => a - b);
    expect(angles[1]! - angles[0]!).toBeCloseTo(BOMBARDIER.spread, 5);
    expect(angles[2]! - angles[1]!).toBeCloseTo(BOMBARDIER.spread, 5);
    for (const drop of state.drops) {
      expect(Math.hypot(drop.speedX, drop.speedY)).toBeCloseTo(BOMBARDIER.dropSpeed, 5);
      expect(drop.radius).toBe(BOMBARDIER.dropRadius);
    }
    // The first fan turns to one side: its middle is not straight on Seven.
    expect(angles[1]).toBeCloseTo(toSeven - BOMBARDIER.fanShift, 1);
    runUntil(state, () => shooter.state === "hovering", 1);
  });

  test("turn the fan a little from one shot to the next: to one side, in the middle, to the other side", () => {
    const state = createState(1, { bombardiers: { count: 1, top: 300 } });
    state.player.immortal = true;
    const shooter = bombardiersOf(state)[0]!;
    /** The turn of each fan: the angle of its middle drop against the direction of the tip. */
    const turns: number[] = [];
    runUntil(
      state,
      () => {
        if (shooter.state === "recoiling" && shooter.stateTicks === 0) {
          const middle = state.drops[state.drops.length - 2]!;
          turns.push(angleOf(middle) - Math.atan2(shooter.aimY, shooter.aimX));
        }
        return turns.length >= 3;
      },
      30,
    );
    expect(turns[0]).toBeCloseTo(-BOMBARDIER.fanShift, 5);
    expect(turns[1]).toBeCloseTo(0, 5);
    expect(turns[2]).toBeCloseTo(BOMBARDIER.fanShift, 5);
  });

  test("let their drops fly out of the field at the side, and then the drops are gone", () => {
    const state = bombardierGame();
    state.drops.push({
      x: FIELD.width / 2 - 5,
      y: 0,
      prevX: 0,
      prevY: 0,
      speedX: 600,
      speedY: 0,
      radius: 11,
    });
    run(state, 0.2);
    expect(state.drops).toHaveLength(0);
  });

  test("do not shoot after the end of the game", () => {
    const state = bombardierGame();
    runUntil(state, () => bombardiersOf(state).some((one) => one.state === "aiming"));
    state.over = "lost";
    const events = run(state, 1);
    expect(events.some((event) => event.type === "bombard")).toBe(false);
    expect(state.drops).toHaveLength(0);
  });
});
