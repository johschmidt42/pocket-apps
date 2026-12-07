import { ARMYANT, type ArmyGroup } from "../content/enemies.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { ArmyAnt, Enemy, GameState } from "./state.ts";

// The army ant ("Wanderameise", the user's choice, 2026-12-07): it takes no place in a formation. Its group is some
// columns; each column is a long chain of ants that flies down through the field on a wave line, leaves the field at
// the bottom and comes back from the top in a new lane, again and again, until all its ants are dead. The head of a
// column chooses the new lane near Seven; the ants behind it follow it in the same lane. Its body is the danger: Seven
// gets out of the way of the column, or cuts it with his shots. See `ARMYANT` in `content/enemies.ts`.

/** A column starts its way down out of the field over the top edge, and ends it under the bottom edge. */
const TOP = FIELD.height / 2 + ARMYANT.radius * 2;
const BOTTOM = -FIELD.height / 2 - ARMYANT.radius * 2;
/** The length of one way down, and of one lap: the way down and the pause over the top edge. */
const DOWN = TOP - BOTTOM;
const LAP = DOWN + ARMYANT.pause;
/** The middle of a lane stays this far from the side edges: the whole wave line is in the field. */
export const LANE_REACH = FIELD.width / 2 - ARMYANT.sway.width - 70;

/** The lap of a way of `travel` field units: 0 for the first way down. */
export function lapOf(travel: number): number {
  return Math.floor(travel / LAP);
}

/**
 * The place on the way of a column in its lane, after `travel` field units: on the wave line of the lane, or over the
 * top edge in the pause between two laps.
 */
export function marchPoint(column: number, lane: number, travel: number): Point & { out: boolean } {
  const lap = lapOf(travel);
  const within = travel - lap * LAP;
  if (within > DOWN) return { x: lane, y: TOP, out: true };
  const y = TOP - within;
  const phase = (column + lap) * 1.7;
  const x =
    lane + Math.sin((2 * Math.PI * within) / ARMYANT.sway.length + phase) * ARMYANT.sway.width;
  return { x, y, out: Math.abs(y) > FIELD.height / 2 + ARMYANT.radius };
}

/** Adds the columns of army ants of a wave to the list. Each ant waits over the top edge for its turn. */
export function addArmyAnts(group: ArmyGroup, enemies: Enemy[]): void {
  for (let column = 0; column < group.columns; column++) {
    for (let index = 0; index < group.length; index++) {
      enemies.push({
        kind: "armyant",
        id: enemies.length + 1,
        x: 0,
        y: TOP,
        prevX: 0,
        prevY: TOP,
        hitPoints: ARMYANT.hitPoints,
        state: "waiting",
        stateTicks: 0,
        gasTicks: 0,
        column,
        delayTicks: ticksOf(
          column * ARMYANT.columnGapSeconds + (index * ARMYANT.spacing) / ARMYANT.speed,
        ),
        travel: 0,
        lap: -1,
        lane: 0,
      });
    }
  }
}

/** True while it is out of the field: before its start, or between two laps. */
export function isOutOfField(ant: ArmyAnt): boolean {
  return ant.state === "waiting" || marchPoint(ant.column, ant.lane, ant.travel).out;
}

/**
 * The lane of an ant that starts its lap `lap`: the lane of the nearest ant ahead of it in its column in the same lap,
 * or, for the head of the column, a new lane: near Seven (`ARMYANT.aimChance`), else anywhere.
 */
function laneFor(state: GameState, ant: ArmyAnt, lap: number): number {
  let ahead: ArmyAnt | undefined;
  for (const enemy of state.enemies) {
    if (enemy.kind !== "armyant" || enemy === ant || enemy.column !== ant.column) continue;
    if (enemy.state !== "marching" || enemy.travel <= ant.travel) continue;
    if (ahead === undefined || enemy.travel < ahead.travel) ahead = enemy;
  }
  if (ahead?.lap === lap) return ahead.lane;
  if (random(state) >= ARMYANT.aimChance) return (random(state) * 2 - 1) * LANE_REACH;
  const near = state.player.x + (random(state) * 2 - 1) * ARMYANT.aimSpread;
  return Math.min(Math.max(near, -LANE_REACH), LANE_REACH);
}

/** Moves one army ant for one tick: it waits for its turn, then it follows its column. */
export function moveArmyAnt(state: GameState, ant: ArmyAnt): void {
  if (ant.state === "waiting") {
    if (ant.stateTicks < ant.delayTicks) return;
    ant.state = "marching";
    ant.stateTicks = 0;
  }
  ant.travel += ARMYANT.speed * TICK_SECONDS;
  const lap = lapOf(ant.travel);
  if (lap !== ant.lap) {
    ant.lane = laneFor(state, ant, lap);
    ant.lap = lap;
  }
  const point = marchPoint(ant.column, ant.lane, ant.travel);
  // From under the bottom edge it jumps over the top edge: the picture must not draw it on the way between.
  const jumped = Math.abs(point.y - ant.y) > DOWN / 2 || ant.stateTicks === 0;
  ant.x = point.x;
  ant.y = point.y;
  if (jumped) {
    ant.prevX = point.x;
    ant.prevY = point.y;
  }
}
