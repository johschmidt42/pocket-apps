import { FROST } from "../content/frost.ts";
import { FIELD } from "./field.ts";
import type { Point } from "./enemy-helpers.ts";

// The plates of the ice of "The First Frost": a fixed pattern of crooked plates over the whole field. Each plate is the area
// that is nearer to its middle than to all others. The picture (`frost-view.ts`) and the rules use the same plates.

export type Plate = {
  x: number;
  y: number;
  /** Its corners, around it to the left. */
  corners: Point[];
  neighbors: number[];
  /** True at the left, the right and the top edge: the ice starts there. */
  edge: boolean;
  /** Its own chance, from 0 to 1: no two plates grow in the same rhythm. */
  own: number;
};

const { columns: COLUMNS, rows: ROWS, crooked: CROOKED } = FROST.plates;
/** The plates reach a little out of the field. */
const OVER = 30;
const WIDE = (FIELD.width + OVER * 2) / COLUMNS;
const HIGH = (FIELD.height + OVER * 2) / ROWS;
const LEFT = -FIELD.width / 2 - OVER;
const BOTTOM = -FIELD.height / 2 - OVER;

/** A fixed number from 0 to 1 for a place of the pattern: no random numbers of the game. */
function chance(place: number, salt: number): number {
  const value = Math.sin(place * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/** The columns and rows around a cell, with the cell itself. */
function around(column: number, row: number, reach: number): number[] {
  const cells: number[] = [];
  for (let other = Math.max(row - reach, 0); other <= Math.min(row + reach, ROWS - 1); other++)
    for (
      let side = Math.max(column - reach, 0);
      side <= Math.min(column + reach, COLUMNS - 1);
      side++
    )
      cells.push(other * COLUMNS + side);
  return cells;
}

const MIDDLES: Point[] = Array.from({ length: COLUMNS * ROWS }, (_, index) => ({
  x: LEFT + ((index % COLUMNS) + 0.5 + (chance(index, 1) - 0.5) * 2 * CROOKED) * WIDE,
  y: BOTTOM + (Math.floor(index / COLUMNS) + 0.5 + (chance(index, 2) - 0.5) * 2 * CROOKED) * HIGH,
}));

/** Cuts off the part of a shape that is nearer to `other` than to `own`. */
function cut(shape: readonly Point[], own: Point, other: Point): Point[] {
  const middle = { x: (own.x + other.x) / 2, y: (own.y + other.y) / 2 };
  const way = { x: other.x - own.x, y: other.y - own.y };
  const over = (point: Point) => (point.x - middle.x) * way.x + (point.y - middle.y) * way.y;
  return shape.flatMap((point, index) => {
    const next = shape[(index + 1) % shape.length] ?? point;
    const here = over(point);
    const there = over(next);
    const kept = here <= 0 ? [point] : [];
    if (here <= 0 === there <= 0) return kept;
    const part = here / (here - there);
    return [
      ...kept,
      { x: point.x + (next.x - point.x) * part, y: point.y + (next.y - point.y) * part },
    ];
  });
}

export const PLATES: readonly Plate[] = MIDDLES.map((middle, index) => {
  const column = index % COLUMNS;
  const row = Math.floor(index / COLUMNS);
  const near = around(column, row, 2).filter((other) => other !== index);
  const [left, right] = [LEFT, LEFT + COLUMNS * WIDE];
  const [bottom, top] = [BOTTOM, BOTTOM + ROWS * HIGH];
  let corners: Point[] = [
    { x: left, y: bottom },
    { x: right, y: bottom },
    { x: right, y: top },
    { x: left, y: top },
  ];
  const neighbors: number[] = [];
  for (const other of near) {
    const place = MIDDLES[other];
    if (place === undefined) continue;
    corners = cut(corners, middle, place);
  }
  // A neighbor shares an edge: two corners are as far from it as from this middle.
  for (const other of near) {
    const place = MIDDLES[other];
    if (place === undefined) continue;
    const shared = corners.filter(
      ({ x, y }) =>
        Math.abs(Math.hypot(x - middle.x, y - middle.y) - Math.hypot(x - place.x, y - place.y)) <
        0.01,
    );
    if (shared.length > 1) neighbors.push(other);
  }
  return {
    ...{ ...middle, corners, neighbors, own: chance(index, 3) },
    edge: column === 0 || column === COLUMNS - 1 || row === ROWS - 1,
  };
});

/** The number of the plate at a place of the field. */
export function plateAt({ x, y }: Point): number {
  const column = Math.min(Math.max(Math.floor((x - LEFT) / WIDE), 0), COLUMNS - 1);
  const row = Math.min(Math.max(Math.floor((y - BOTTOM) / HIGH), 0), ROWS - 1);
  let best = row * COLUMNS + column;
  let least = Infinity;
  for (const index of around(column, row, 1)) {
    const middle = MIDDLES[index];
    if (middle === undefined) continue;
    const far = (middle.x - x) ** 2 + (middle.y - y) ** 2;
    if (far >= least) continue;
    least = far;
    best = index;
  }
  return best;
}
