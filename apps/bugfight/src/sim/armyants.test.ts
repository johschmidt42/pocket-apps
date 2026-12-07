import { describe, expect, test } from "vitest";
import { ARMYANT } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { isOutOfField, LANE_REACH, lapOf, marchPoint } from "./armyants.ts";
import { simOf } from "./enemy-kinds.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type ArmyAnt, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const antsOf = (state: GameState): ArmyAnt[] =>
  state.enemies.filter((enemy): enemy is ArmyAnt => enemy.kind === "armyant");

/** A game with the wave of army ants. Nothing can hurt Seven. */
function game(): GameState {
  const state = createState(1, WAVES.armyants);
  state.player.immortal = true;
  return state;
}

describe("the army ants", () => {
  test("come as columns of a chain each, and wait over the top edge for their turn", () => {
    const state = game();
    const ants = antsOf(state);
    expect(ants).toHaveLength(2 * 18);
    expect(ants.every((ant) => ant.y > FIELD.height / 2 && isOutOfField(ant))).toBe(true);
    expect(simOf("armyant").botIgnores?.(ants[0]!)).toBe(true);
  });

  test("a column flies down on a wave line, one ant behind the other, and all ants of a lap fly in one lane", () => {
    const state = game();
    runUntil(
      state,
      () =>
        antsOf(state)
          .filter((ant) => ant.column === 0)
          .every((ant) => ant.lap === 0),
      6,
    );
    const column = antsOf(state).filter((ant) => ant.column === 0);
    expect(new Set(column.map((ant) => ant.lane)).size).toBe(1);
    expect(Math.abs(column[0]!.lane)).toBeLessThanOrEqual(LANE_REACH);
    // The head is lowest, and the ants are about `spacing` apart on the way.
    const travels = column.map((ant) => ant.travel);
    for (let index = 1; index < travels.length; index++) {
      expect(travels[index - 1]! - travels[index]!).toBeCloseTo(ARMYANT.spacing, -1);
    }
    // The wave line: the head goes to both sides of its lane on its way down.
    const head = column[0]!;
    const xs: number[] = [];
    while (lapOf(head.travel) === 0 && !isOutOfField(head)) {
      step(state, NO_INPUT);
      xs.push(head.x - head.lane);
    }
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(ARMYANT.sway.width * 1.5);
  });

  test("the head chooses the lane of each lap, often near Seven, and the column follows it", () => {
    const state = game();
    state.player.x = 400;
    const head = antsOf(state)[0]!;
    const lanes = new Map<number, number>();
    for (let tick = 0; tick < 40 * TICKS_PER_SECOND; tick++) {
      step(state, NO_INPUT);
      lanes.set(head.lap, head.lane);
      // The ants behind the head fly in its lane.
      const column = antsOf(state).filter((ant) => ant.column === 0 && ant.lap === head.lap);
      expect(new Set(column.map((ant) => ant.lane)).size).toBe(1);
    }
    const all = [...lanes.values()];
    expect(all.length).toBeGreaterThanOrEqual(5);
    expect(all.every((lane) => Math.abs(lane) <= LANE_REACH)).toBe(true);
    expect(all.some((lane) => Math.abs(lane - 400) <= ARMYANT.aimSpread)).toBe(true);
  });

  test("between two laps, it waits over the top edge, and the picture does not draw it on the way back up", () => {
    const state = game();
    const head = antsOf(state)[0]!;
    runUntil(
      state,
      () => head.state === "marching" && isOutOfField(head) && head.lap === 0 && head.y > 0,
      20,
    );
    expect(head.y).toBeGreaterThan(FIELD.height / 2);
    expect(head.prevY).toBe(head.y);
    expect(marchPoint(0, 0, 0).out).toBe(true);
  });

  test("a column comes again and again until its ants are dead", () => {
    const state = game();
    for (let tick = 0; tick < 30 * TICKS_PER_SECOND; tick++) step(state, NO_INPUT);
    expect(Math.max(...antsOf(state).map((ant) => ant.lap))).toBeGreaterThanOrEqual(3);
    expect(state.over).toBeNull();
  });
});
