import { WALKING_LEAF } from "../content/walkingleaf.ts";
import { smooth } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { HidePlace } from "./state.ts";

// The game of hide and seek of the Walking Leaf (`walkingleaf.ts`): the places of the leaves and of her, their way to
// the places, and the wind that sways them. All leaves sway together. She sways a little later than they do (`lag`):
// an attentive player sees it.

const { hide } = WALKING_LEAF;

/** The places of the hide: `columns` columns and two rows. */
const ROWS = 2;

/** The sway of the wind at the tick `tick`, from -1 to 1. A lag (a part of a sway) gives a later sway. */
export function windSway(tick: number, lag = 0): number {
  return Math.sin(2 * Math.PI * ((tick * TICK_SECONDS) / hide.swaySeconds - lag));
}

/**
 * The place and the turn of a thing that lies in the wind: it swings to the side, and it tilts as it swings. `size`
 * makes the swing larger for a larger leaf. The turn is in radians: 0 points its front up.
 */
export function swayOf(
  place: HidePlace,
  tick: number,
  lag: number,
  size = 1,
): Point & { turn: number } {
  const swing = windSway(tick, lag);
  const tilt = windSway(tick, lag - 0.25);
  return {
    x: place.homeX + hide.sway * size * swing,
    y: place.homeY,
    turn: place.spin + hide.swayTurn * tilt,
  };
}

/** The direction of the front of a thing with this turn (0: up), as a unit vector. */
export function aimOf(turn: number): { aimX: number; aimY: number } {
  return { aimX: -Math.sin(turn), aimY: Math.cos(turn) };
}

/**
 * The place on the way from the start of a thing to its place, at `part` (0 to 1) of the way: a curve that bends
 * `bend` units to the side in its middle. Slow at the start and at the end.
 */
export function onCurve(place: HidePlace, part: number): Point {
  const way = smooth(part);
  const dx = place.homeX - place.fromX;
  const dy = place.homeY - place.fromY;
  const length = Math.max(Math.hypot(dx, dy), 1);
  const out = place.bend * 4 * way * (1 - way);
  return {
    x: place.fromX + dx * way - (dy / length) * out,
    y: place.fromY + dy * way + (dx / length) * out,
  };
}

/**
 * `count` places for the leaves and for her, in random cells of the grid. Each place has a small random shift. At most
 * one place for each cell: more places than cells give the cells again.
 */
export function hidePlaces(state: { seed: number }, count: number): Point[] {
  const { columns, left, right, low, high, jitter } = hide;
  const cells: Point[] = [];
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < ROWS; row++) {
      // The rows are staggered: a leaf of the low row is between two leaves of the high row.
      const shift = row === 0 ? 0 : (right - left) / (columns - 1) / 2;
      const x =
        left + ((right - left) * column) / (columns - 1) + shift * (column % 2 === 0 ? 1 : -1);
      cells.push({ x, y: row === 0 ? high : low });
    }
  }
  for (let index = cells.length - 1; index > 0; index--) {
    const other = Math.floor(random(state) * (index + 1));
    const cell = cells[index];
    const swap = cells[other];
    if (cell === undefined || swap === undefined) continue;
    cells[index] = swap;
    cells[other] = cell;
  }
  return Array.from({ length: count }, (_, index) => {
    const cell = cells[index % cells.length] ?? { x: 0, y: high };
    return {
      x: cell.x + (random(state) * 2 - 1) * jitter,
      y: cell.y + (random(state) * 2 - 1) * jitter,
    };
  });
}

/**
 * Sends a thing on its way to a new place `to`, from where it is now (`from`): its way bends to a random side. It gets
 * a new random turn.
 */
export function sendTo(state: { seed: number }, place: HidePlace, from: Point, to: Point): void {
  place.fromX = from.x;
  place.fromY = from.y;
  place.homeX = to.x;
  place.homeY = to.y;
  place.bend = (random(state) < 0.5 ? -1 : 1) * (60 + random(state) * 110);
  place.spin = (random(state) * 2 - 1) * 1.2;
}

/** The thing drifts down for one tick at its place. */
export function drift(place: HidePlace): void {
  place.homeY -= hide.drift * TICK_SECONDS;
}
