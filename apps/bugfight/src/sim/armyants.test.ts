import { describe, expect, test } from "vitest";
import { ARMY_PATHS, ARMYANT, type ArmyPath } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { isOutOfField, lapLength, laneReach, marchPoint } from "./armyants.ts";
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

/** The points of a lap, from its start to its end, each 10 field units. */
function pointsOf(path: ArmyPath, lane = 0, side: 1 | -1 = 1) {
  const points = [];
  for (let within = 0; within <= lapLength(path); within += 10) {
    points.push(marchPoint({ path, lane, side }, within));
  }
  return points;
}

describe("the army ants", () => {
  test("come as columns of a chain each, and wait over the top edge for their turn", () => {
    const state = game();
    const ants = antsOf(state);
    expect(ants).toHaveLength(2 * 18);
    expect(ants.every((ant) => ant.y > FIELD.height / 2 && isOutOfField(ant))).toBe(true);
    expect(simOf("armyant").botIgnores?.(ants[0]!)).toBe(true);
  });

  test("each path starts over the top edge, stays in the field at its side, and ends out of the field", () => {
    for (const path of ARMY_PATHS) {
      const reach = laneReach(path);
      for (const side of [1, -1] as const) {
        const points = pointsOf(path, reach, side);
        expect(points[0]!.y).toBeGreaterThan(FIELD.height / 2);
        expect(points.at(-1)!.out).toBe(true);
        expect(Math.max(...points.map((point) => Math.abs(point.x)))).toBeLessThan(FIELD.width / 2);
        expect(points.some((point) => !point.out)).toBe(true);
      }
    }
  });

  test("the paths differ: the wave sways, the slant crosses the field, the loop turns, the U goes back up", () => {
    const span = (path: ArmyPath) => {
      const xs = pointsOf(path)
        .filter((point) => !point.out)
        .map((point) => point.x);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(span("wave")).toBeGreaterThan(ARMYANT.sway.width * 1.5);
    expect(span("slant")).toBeGreaterThan(500);
    // The loop goes up again in its loop: a point is higher than the point before it.
    const loop = pointsOf("loop");
    expect(loop.some((point, index) => index > 0 && point.y > loop[index - 1]!.y + 1)).toBe(true);
    // The U turns over the place of Seven and goes back over the top edge.
    const uturn = pointsOf("uturn");
    expect(Math.min(...uturn.map((point) => point.y))).toBeGreaterThan(-FIELD.height / 2 + 100);
    const pathEnd = uturn.filter((point) => !point.out || point.y > 0).at(-1)!;
    expect(pathEnd.y).toBeGreaterThan(FIELD.height / 2);
  });

  test("the head chooses each lap; the column follows it on the same path, in the same lane", () => {
    const state = game();
    state.player.x = 400;
    const head = antsOf(state)[0]!;
    const laps = new Map<number, { path: ArmyPath; lane: number }>();
    for (let tick = 0; tick < 60 * TICKS_PER_SECOND; tick++) {
      step(state, NO_INPUT);
      if (head.lap >= 0) laps.set(head.lap, { path: head.path, lane: head.lane });
      const column = antsOf(state).filter((ant) => ant.column === 0 && ant.lap === head.lap);
      expect(
        new Set(column.map((ant) => `${ant.path} ${String(ant.lane)} ${String(ant.side)}`)).size,
      ).toBe(1);
    }
    const all = [...laps.values()];
    expect(all.length).toBeGreaterThanOrEqual(6);
    expect(new Set(all.map((lap) => lap.path)).size).toBeGreaterThanOrEqual(3);
    expect(all.every((lap) => Math.abs(lap.lane) <= laneReach(lap.path))).toBe(true);
    expect(all.some((lap) => Math.abs(lap.lane - 400) <= ARMYANT.aimSpread)).toBe(true);
  });

  test("between two laps, it waits over the top edge, and the picture does not draw it on the way back up", () => {
    const state = game();
    const head = antsOf(state)[0]!;
    runUntil(state, () => head.state === "marching" && isOutOfField(head) && head.y > 0, 20);
    expect(head.y).toBeGreaterThan(FIELD.height / 2);
    expect(head.prevY).toBe(head.y);
  });

  test("a column comes again and again until its ants are dead", () => {
    const state = game();
    for (let tick = 0; tick < 30 * TICKS_PER_SECOND; tick++) step(state, NO_INPUT);
    expect(Math.max(...antsOf(state).map((ant) => ant.lap))).toBeGreaterThanOrEqual(3);
    expect(state.over).toBeNull();
  });
});
