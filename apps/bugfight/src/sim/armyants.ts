import { ARMY_PATHS, ARMYANT, type ArmyGroup, type ArmyPath } from "../content/enemies.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { alongPath, pathLength, samplePath, type SampledPath } from "./paths.ts";
import { random } from "./random.ts";
import type { ArmyAnt, Enemy, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The army ant ("Wanderameise", the user's choice, 2026-12-07): it takes no place in a formation. Its group is some
// columns; each column is a long chain of ants that flies down through the field on a wave line, leaves the field at
// the bottom and comes back from the top in a new lane, again and again, until all its ants are dead. The head of a
// column chooses the path and the lane of each lap, often near Seven; the ants behind it follow it. Its body is the danger: Seven
// gets out of the way of the column, or cuts it with his shots. See `ARMYANT` in `content/enemies.ts`.

/** A column starts its lap out of the field over the top edge. Most paths end under the bottom edge. */
const TOP = FIELD.height / 2 + ARMYANT.radius * 2;
const BOTTOM = -TOP;

/** The loop of the path "loop": its middle and its radius. */
const LOOP = { x: 110, y: -40, radius: 110 };

/**
 * The points of each path, for a lane in the middle of the field and a column that bends to the right (a column that
 * bends to the left flies the mirror picture), and the farthest that the path goes to a side of its lane.
 */
const PATH_POINTS: Record<ArmyPath, { points: Point[]; reach: number }> = {
  wave: {
    points: Array.from({ length: 25 }, (_, step) => {
      const down = ((TOP - BOTTOM) * step) / 24;
      return {
        x: Math.sin((2 * Math.PI * down) / ARMYANT.sway.length) * ARMYANT.sway.width,
        y: TOP - down,
      };
    }),
    reach: ARMYANT.sway.width,
  },
  slant: {
    points: [
      { x: -380, y: TOP },
      { x: -130, y: 150 },
      { x: 130, y: -150 },
      { x: 380, y: BOTTOM },
    ],
    reach: 380,
  },
  loop: {
    points: [
      { x: 0, y: TOP },
      { x: 0, y: 200 },
      ...Array.from({ length: 13 }, (_, step) => {
        const angle = Math.PI + (2 * Math.PI * step) / 12;
        return {
          x: LOOP.x + Math.cos(angle) * LOOP.radius,
          y: LOOP.y + Math.sin(angle) * LOOP.radius,
        };
      }),
      { x: 0, y: -180 },
      { x: 0, y: BOTTOM },
    ],
    reach: 2 * LOOP.radius,
  },
  uturn: {
    points: [
      { x: -100, y: TOP },
      { x: -100, y: 80 },
      { x: -80, y: -160 },
      { x: 0, y: -250 },
      { x: 80, y: -160 },
      { x: 100, y: 80 },
      { x: 100, y: TOP },
    ],
    reach: 100,
  },
};

const PATHS: Record<ArmyPath, SampledPath> = {
  wave: samplePath(PATH_POINTS.wave.points),
  slant: samplePath(PATH_POINTS.slant.points),
  loop: samplePath(PATH_POINTS.loop.points),
  uturn: samplePath(PATH_POINTS.uturn.points),
};

/** The middle of a lane stays this far from the side edges: the whole path is in the field. */
export function laneReach(path: ArmyPath): number {
  return FIELD.width / 2 - PATH_POINTS[path].reach - 70;
}

/** The way of one lap: the path and the pause over the top edge after it. */
export function lapLength(path: ArmyPath): number {
  return pathLength(PATHS[path]) + ARMYANT.pause;
}

/** The lap of a column: its path, the middle of its lane, and its side (1: as drawn, -1: the mirror picture). */
export type Lap = { path: ArmyPath; lane: number; side: 1 | -1 };

/**
 * The place on a lap after `within` field units of it: on its path, or over the top edge in the pause after the path.
 */
export function marchPoint(lap: Lap, within: number): Point & { out: boolean } {
  const path = PATHS[lap.path];
  const length = pathLength(path);
  if (within > length) return { x: lap.lane, y: TOP, out: true };
  const point = alongPath(path, within / length);
  const x = lap.lane + lap.side * point.x;
  return { x, y: point.y, out: Math.abs(point.y) > FIELD.height / 2 + ARMYANT.radius };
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
        lapStart: 0,
        path: "wave",
        lane: 0,
        side: 1,
      });
    }
  }
}

/** True while it is out of the field: before its start, or between two laps. */
export function isOutOfField(ant: ArmyAnt): boolean {
  return ant.state === "waiting" || marchPoint(ant, ant.travel - ant.lapStart).out;
}

/**
 * The lap that an ant starts: the lap of the nearest ant ahead of it in its column, if that ant flies the same lap. Else
 * the ant is the head of its column, and it chooses a new lap: a path, a side, and a lane near Seven
 * (`ARMYANT.aimChance`) or anywhere.
 */
function lapFor(state: GameState, ant: ArmyAnt, lap: number): Lap {
  let ahead: ArmyAnt | undefined;
  for (const enemy of state.enemies) {
    if (enemy.kind !== "armyant" || enemy === ant || enemy.column !== ant.column) continue;
    if (enemy.state !== "marching" || enemy.travel <= ant.travel) continue;
    if (ahead === undefined || enemy.travel < ahead.travel) ahead = enemy;
  }
  if (ahead?.lap === lap) return { path: ahead.path, lane: ahead.lane, side: ahead.side };
  const path = ARMY_PATHS[Math.floor(random(state) * ARMY_PATHS.length)] ?? "wave";
  const side = random(state) < 0.5 ? 1 : -1;
  const reach = laneReach(path);
  if (random(state) >= ARMYANT.aimChance)
    return { path, side, lane: (random(state) * 2 - 1) * reach };
  const near = aimPointOf(state, ant).x + (random(state) * 2 - 1) * ARMYANT.aimSpread;
  return { path, side, lane: Math.min(Math.max(near, -reach), reach) };
}

/** Moves one army ant for one tick: it waits for its turn, then it follows its column, lap by lap. */
export function moveArmyAnt(state: GameState, ant: ArmyAnt): void {
  if (ant.state === "waiting") {
    if (ant.stateTicks < ant.delayTicks) return;
    ant.state = "marching";
    ant.stateTicks = 0;
  }
  ant.travel += ARMYANT.speed * TICK_SECONDS;
  if (ant.lap < 0 || ant.travel - ant.lapStart > lapLength(ant.path)) {
    if (ant.lap >= 0) ant.lapStart += lapLength(ant.path);
    ant.lap += 1;
    Object.assign(ant, lapFor(state, ant, ant.lap));
  }
  const point = marchPoint(ant, ant.travel - ant.lapStart);
  // From under the bottom edge it jumps over the top edge, and over the top edge to its new lane: the picture must not
  // draw it on the way between.
  const jumped =
    Math.abs(point.y - ant.y) > FIELD.height / 2 ||
    Math.abs(point.x - ant.x) > FIELD.width / 4 ||
    ant.stateTicks === 0;
  ant.x = point.x;
  ant.y = point.y;
  if (jumped) {
    ant.prevX = point.x;
    ant.prevY = point.y;
  }
}
