import { POPCORN } from "../content/popcorn.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { kernelHeight, secondsLeft } from "./popcorn.ts";
import type { Enemy, GameState, Kernel, SwatNow } from "./state.ts";
import {
  fullestFood,
  inField,
  isSwatHitting,
  swatArea,
  swatHole,
  swatsOf,
  underSwat,
} from "./swatter.ts";

// What the bot does in the two hazard levels of chapter 3: it leads the shadow of the fly swatter over the flies and gets
// out at the mark, and it shoots the kernel of corn first that lands first.

/** The bot stays this far out of a mark, and this far inside of the field. */
const MARGIN = 42;
const EDGE = 40;
/** It gets out this long before the shadow stops: a person sees it coming too. */
const EARLY_SECONDS = 0.1;

const far = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.y - other.y);

const isInside = ({ x, y }: Point) =>
  Math.abs(x) < FIELD.width / 2 - EDGE && Math.abs(y) < FIELD.height / 2 - EDGE;

/** In the hole, the bot stays this near to its middle. */
const HOLE_MARGIN = 30;

/** True while the bot must be out of the stroke: it stops now, it stands still, or it hits. */
function isDanger(now: SwatNow): boolean {
  const { phase, ticks, swat } = now;
  if (phase === "follow") return ticks * TICK_SECONDS > swat.follow - EARLY_SECONDS;
  return phase === "lock" || isSwatHitting(now);
}

/** A sweep hits its whole lane. For the way out, its head is as long as the field. */
function isUnder(now: SwatNow, at: Point): boolean {
  if (now.swat.move === "sweep") {
    return Math.abs(at.y - now.y) < swatArea(now.swat).half + MARGIN;
  }
  const hole = swatHole(now.swat);
  const inHole = hole !== null && far(inField(now, hole), at) < HOLE_MARGIN;
  return !inHole && (underSwat(now, at, MARGIN) || isInHole(now, at));
}

/** True in the outer part of the hole: too near to its edge. */
function isInHole(now: SwatNow, at: Point): boolean {
  const hole = swatHole(now.swat);
  return hole !== null && far(inField(now, hole), at) < hole.radius;
}

/** The ways out of a stroke: over its sides, or into its hole. */
function waysOut(now: SwatNow, from: Point): Point[] {
  const { half, low, high } = swatArea(now.swat);
  if (now.swat.move === "sweep") {
    return [1, -1].map((side) => ({ x: from.x, y: now.y + side * (half + MARGIN + 6) }));
  }
  const cos = Math.cos(now.swat.turn);
  const sin = Math.sin(now.swat.turn);
  const dx = from.x - now.x;
  const dy = from.y - now.y;
  const on = { x: dx * cos + dy * sin, y: dy * cos - dx * sin };
  const out = MARGIN + 6;
  const hole = swatHole(now.swat);
  return [
    { x: half + out, y: on.y },
    { x: -half - out, y: on.y },
    { x: on.x, y: high + out },
    { x: on.x, y: low - out },
    ...(hole === null ? [] : [{ x: hole.x, y: hole.y }]),
  ].map((place) => inField(now, place));
}

/**
 * Where the bot flies in the level of the fly swatter: out of a mark, else to the flies while a shadow follows it: the
 * shadow comes after it. Undefined in other levels and when it has nothing to do.
 */
export function fightSwatter(state: GameState): Point | undefined {
  const swats = swatsOf(state);
  const { player } = state;
  const dangers = swats.filter(isDanger);
  if (dangers.some((now) => isUnder(now, player))) {
    const free = dangers
      .flatMap((now) => waysOut(now, player))
      .filter(isInside)
      .filter((place) => !dangers.some((now) => isUnder(now, place)))
      .toSorted((one, other) => far(one, player) - far(other, player))[0];
    if (free !== undefined) return free;
  }
  if (dangers.length > 0) return { x: player.x, y: player.y };
  const follows = swats.some(({ phase, swat }) => phase === "follow" && swat.aim === "seven");
  const flies = state.enemies.some(
    ({ kind, state: now }) => kind === "lazyfly" && now === "sitting",
  );
  if (!follows || !flies) return undefined;
  return fullestFood(state);
}

/** The most urgent kernel, alone in a list. An empty list in other levels. */
export function kernelToShoot({ player, enemies }: GameState): Enemy[] {
  const kernels = enemies
    .filter(
      (enemy): enemy is Kernel =>
        enemy.kind === "kernel" && enemy.y > player.y + 50 && kernelHeight(enemy) === 0,
    )
    .map((kernel) => ({
      kernel,
      // The giant one needs many stones: it counts early. A near one is faster to reach.
      wait:
        secondsLeft(kernel) -
        (kernel.size === "giant" ? 2.4 : kernel.size === "big" ? 1 : 0) +
        Math.abs(kernel.x - player.x) / 700,
    }))
    .toSorted((one, other) => one.wait - other.wait);
  return kernels.slice(0, 1).map(({ kernel }) => kernel);
}

/** The x at which a stone meets a kernel: the kernel flies on while the stone is on its way. */
export function meetX(kernel: Kernel, fromY: number, stoneSpeed: number): number {
  const seconds = Math.max(kernel.y - fromY, 0) / stoneSpeed;
  const most = Math.abs(POPCORN.muffins[0]?.x ?? 0) + 120;
  const ahead = kernel.x + ((kernel.x - kernel.prevX) / TICK_SECONDS) * seconds;
  return Math.min(Math.max(ahead, -most), most);
}
