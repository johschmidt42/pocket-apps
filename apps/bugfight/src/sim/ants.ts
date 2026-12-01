import { ANT, type AntGroup } from "../content/enemies.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Ant, Enemy, FireAnt, GameState, Leafcutter, Side } from "./state.ts";

/** The corner out of the field from which an ant comes. */
function cornerOf(side: Side): Point {
  return { x: side * (FIELD.width / 2 + 120), y: FIELD.height / 2 + 80 };
}

/** A place in a block of ants, with its corner and its delay. */
export type BlockStart = {
  column: number;
  row: number;
  side: Side;
  /** The place out of the field where it waits: its corner. */
  corner: Point;
  delayTicks: number;
};

/**
 * The places of a block of ants, in the order of their start: row by row, and in each row the outer column first at
 * each corner.
 */
export function blockStarts(block: AntGroup): BlockStart[] {
  const half = block.columns / 2;
  const starts: BlockStart[] = [];
  for (let row = 0; row < block.rows; row++) {
    for (let column = 0; column < block.columns; column++) {
      const side = column < half ? -1 : 1;
      // The ants of one corner start row by row, the outer column first.
      const order = row * Math.ceil(half) + (side < 0 ? column : block.columns - 1 - column);
      starts.push({
        column,
        row,
        side,
        corner: cornerOf(side),
        delayTicks: ticksOf(order * block.entryGapSeconds),
      });
    }
  }
  return starts;
}

/** Adds the block of ants of a wave to the list. All wait out of the field. */
export function addAnts(block: AntGroup, enemies: Enemy[]): void {
  for (const { column, row, side, corner, delayTicks } of blockStarts(block)) {
    enemies.push({
      kind: "ant",
      id: enemies.length + 1,
      x: corner.x,
      y: corner.y,
      prevX: corner.x,
      prevY: corner.y,
      hitPoints: ANT.hitPoints,
      state: "waiting",
      stateTicks: 0,
      column,
      row,
      side,
      delayTicks,
      gasTicks: 0,
    });
  }
}

/** An enemy that flies in a block as the ants: the flying ant and the carpenter ant. */
type InBlock = { column: number; row: number; side: Side; stateTicks: number };

/** The place of an ant in the block at a tick. The block moves to the left and to the right. */
export function placeOf(block: AntGroup, ant: InBlock, tick: number): Point {
  const sway =
    Math.sin((2 * Math.PI * tick * TICK_SECONDS) / block.swaySeconds) * block.swayDistance;
  return {
    x: (ant.column - (block.columns - 1) / 2) * block.spacingX + sway,
    y: block.top - ant.row * block.spacingY,
  };
}

/**
 * The way of an ant from the corner to the place: the ant dives down into the field, then it climbs to its place.
 * `part` goes from 0 (corner) to 1 (place). The way is a Bezier curve with two control points.
 */
function entryPoint(ant: InBlock, place: Point, part: number): Point {
  const start = cornerOf(ant.side);
  const dive = { x: ant.side * 450, y: -480 };
  const climb = { x: place.x - ant.side * 150, y: place.y - 380 };
  const rest = 1 - part;
  const a = rest * rest * rest;
  const b = 3 * rest * rest * part;
  const c = 3 * rest * part * part;
  const d = part * part * part;
  return {
    x: a * start.x + b * dive.x + c * climb.x + d * place.x,
    y: a * start.y + b * dive.y + c * climb.y + d * place.y,
  };
}

/**
 * The point of an ant on its way from the corner to its place, in the state "entering". `arrived` is true at the end
 * of the way: then the ant takes its place in the block.
 */
export function entryOf(
  block: AntGroup,
  ant: InBlock,
  place: Point,
): { point: Point; arrived: boolean } {
  const entryTicks = ticksOf(block.entrySeconds);
  // Fast at first, slow at the end.
  const rest = 1 - Math.min(ant.stateTicks / entryTicks, 1);
  return { point: entryPoint(ant, place, 1 - rest * rest), arrived: ant.stateTicks >= entryTicks };
}

/** Moves one ant for one tick. An ant in the formation can start to spit. */
export function moveAnt(state: GameState, ant: Ant, block: AntGroup): void {
  moveInBlock(state, ant, block, ANT.spit.everySeconds);
}

/**
 * Moves an ant of a block for one tick: the flying ant, the fire ant or the leafcutter ant. In the formation, it starts to spit one time
 * in `spitEverySeconds`, on average.
 */
export function moveInBlock(
  state: GameState,
  ant: Ant | FireAnt | Leafcutter,
  block: AntGroup,
  spitEverySeconds: number,
): void {
  const place = placeOf(block, ant, state.tick);

  if (ant.state === "waiting") {
    if (ant.stateTicks < ant.delayTicks) return;
    setState(ant, "entering");
  }
  if (ant.state === "entering") {
    const { point, arrived } = entryOf(block, ant, place);
    ant.x = point.x;
    ant.y = point.y;
    if (arrived) setState(ant, "formation");
    return;
  }

  ant.x = place.x;
  ant.y = place.y;
  if (ant.state === "formation") {
    if (state.over === null && random(state) < TICK_SECONDS / spitEverySeconds) {
      setState(ant, "spitting");
    }
    return;
  }
  if (spitStep(state, ant, ANT.radius)) setState(ant, "formation");
}

/**
 * One tick of a spit, as the flying ant spits: the drop leaves at the moment of the motion "spit" and falls straight
 * down from under the head. The carpenter ant spits the same way. `radius` is the radius of the spitter. Returns true
 * at the end of the spit.
 */
export function spitStep(
  state: GameState,
  spitter: Point & { stateTicks: number },
  radius: number,
): boolean {
  if (spitter.stateTicks === ticksOf(ANT.spit.leaveSeconds)) {
    const y = spitter.y - radius * 0.6;
    state.drops.push({
      x: spitter.x,
      y,
      prevX: spitter.x,
      prevY: y,
      speedX: 0,
      speedY: -ANT.spit.speed,
      radius: ANT.spit.radius,
    });
  }
  return spitter.stateTicks >= ticksOf(ANT.spit.seconds);
}
