import type { FlightPath } from "../content/enemies.ts";
import { setState, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { alongPath, pathLength, samplePath, type SampledPath } from "./paths.ts";
import type { Enemy, GameState, PathFlier } from "./state.ts";

// The paths of the flights through the field (`FLIGHT_PATHS`): the swarms of the nuptial flight (`nuptial.ts`) and the
// honeypot ants (`honey.ts`) fly them at one speed each, from out of the field through it and out again.

/** A lemniscate (a figure eight on its side) around (0, 60), from its left end once around. */
function figureEight(): Point[] {
  return Array.from({ length: 17 }, (_, step) => {
    const angle = -Math.PI / 2 + (step / 16) * 2 * Math.PI;
    return { x: 560 * Math.sin(angle), y: 60 + 440 * Math.sin(angle) * Math.cos(angle) };
  });
}

/** A spiral around (0, 20) from far out in one and a half turns to near the middle. */
function spiralIn(): Point[] {
  return Array.from({ length: 25 }, (_, step) => {
    const angle = Math.PI / 2 + (step / 24) * 3 * Math.PI;
    const radius = 380 - (step / 24) * 260;
    return { x: Math.cos(angle) * radius * 1.4, y: 20 + Math.sin(angle) * radius };
  });
}

/**
 * The points of each path, for a flight from the left (a flight from the right flies the mirror picture). Each path
 * starts and ends out of the field (x ±800, y ±450):
 * - "arc": a wide arc down through the middle and up again.
 * - "wave": a wave across the field.
 * - "drop": a straight column from the top edge down, past Seven, out at the bottom. The `aim` of the swarm gives
 *   its place: on Seven or at one of his sides.
 * - "loop": across the top, a loop down to the lower half, and out.
 * - "dive": down at the side, a curve near the bottom edge, up at the other side.
 * - "eight": a figure eight across the field.
 * - "zigzag": across the field and back, lower each time, the last time near Seven.
 * - "spiral": from the top in a spiral to the middle, and out at the side.
 * - "snake": from the top edge down in a big S, wide to the right, wide to the left, and out at the bottom (the path of
 *   the big ships in Chicken Invaders 3 that the user showed, 2026-12-10).
 */
const PATH_POINTS: Record<FlightPath, Point[]> = {
  arc: [
    { x: -900, y: 330 },
    { x: -480, y: 60 },
    { x: 0, y: -60 },
    { x: 480, y: 60 },
    { x: 900, y: 330 },
  ],
  wave: [
    { x: -900, y: 60 },
    { x: -600, y: 210 },
    { x: -300, y: -90 },
    { x: 0, y: 210 },
    { x: 300, y: -90 },
    { x: 600, y: 210 },
    { x: 900, y: 60 },
  ],
  drop: [
    { x: 0, y: 540 },
    { x: 0, y: 0 },
    { x: 0, y: -560 },
  ],
  loop: [
    { x: -900, y: 240 },
    { x: -400, y: 250 },
    { x: 100, y: 250 },
    { x: 330, y: 30 },
    { x: 100, y: -190 },
    { x: -130, y: 30 },
    { x: 100, y: 250 },
    { x: 480, y: 270 },
    { x: 900, y: 300 },
  ],
  dive: [
    { x: -420, y: 540 },
    { x: -400, y: 150 },
    { x: -260, y: -250 },
    { x: 0, y: -360 },
    { x: 260, y: -250 },
    { x: 400, y: 150 },
    { x: 420, y: 540 },
  ],
  eight: [{ x: -900, y: 140 }, ...figureEight(), { x: -760, y: 300 }, { x: -620, y: 560 }],
  zigzag: [
    { x: -900, y: 330 },
    { x: 500, y: 260 },
    { x: 600, y: 170 },
    { x: -500, y: 60 },
    { x: -600, y: -40 },
    { x: 500, y: -170 },
    { x: 600, y: -260 },
    { x: -900, y: -330 },
  ],
  spiral: [{ x: -60, y: 560 }, ...spiralIn(), { x: 420, y: -40 }, { x: 950, y: -90 }],
  snake: [
    { x: -250, y: 560 },
    { x: -100, y: 380 },
    { x: 250, y: 300 },
    { x: 420, y: 170 },
    { x: 250, y: 40 },
    { x: -250, y: -40 },
    { x: -420, y: -170 },
    { x: -250, y: -300 },
    { x: 100, y: -380 },
    { x: 250, y: -560 },
  ],
};

const SAMPLED: Record<FlightPath, SampledPath> = {
  arc: samplePath(PATH_POINTS.arc),
  wave: samplePath(PATH_POINTS.wave),
  drop: samplePath(PATH_POINTS.drop),
  loop: samplePath(PATH_POINTS.loop),
  dive: samplePath(PATH_POINTS.dive),
  eight: samplePath(PATH_POINTS.eight),
  zigzag: samplePath(PATH_POINTS.zigzag),
  spiral: samplePath(PATH_POINTS.spiral),
  snake: samplePath(PATH_POINTS.snake),
};

/**
 * The point on a path after the way `flown`, mirrored for a flight from the right, and moved to the right by `shift`
 * (the place of a column that falls by Seven).
 */
export function flightPoint(path: FlightPath, side: 1 | -1, flown: number, shift = 0): Point {
  const sampled = SAMPLED[path];
  const point = alongPath(sampled, flown / pathLength(sampled));
  return { x: side * point.x + shift, y: point.y };
}

/** The length of a path: a flier at its end is out of the field. */
export function flightLength(path: FlightPath): number {
  return pathLength(SAMPLED[path]);
}

/**
 * The time from the start of a chain of `count` fliers on a path, `gapSeconds` apart, until the last one left the
 * field at the end of the path.
 */
export function chainSeconds(
  path: FlightPath,
  speed: number,
  count: number,
  gapSeconds: number,
): number {
  return (count - 1) * gapSeconds + flightLength(path) / speed;
}

/** The seconds since the wave of the flights started: the swarms and the passes start on time. */
export function flightTime(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** Moves a flier for one tick: after its start, it flies along its path. */
export function flyAlong(flier: PathFlier & Enemy): void {
  if (flier.state === "waiting") {
    if (flier.stateTicks < flier.delayTicks) return;
    setState(flier, "flying");
  }
  flier.flown += flier.speed * TICK_SECONDS;
  const point = flightPoint(flier.path, flier.side, flier.flown, flier.shift);
  flier.x = point.x;
  flier.y = point.y;
}

/** True for a flier at the end of its path: it left the field. */
export function flewOut(flier: PathFlier): boolean {
  return flier.flown >= flightLength(flier.path);
}
