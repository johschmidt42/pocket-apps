import type { AntGroup, BlockEntry } from "../content/enemies.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Side } from "./state.ts";

/**
 * The formations and the ways in of a block: the flying ants, the fire ants, the carpenter ants and the leafcutter
 * ants. A block has `columns × rows` places. Its group says the shape of the places (`formation`), the way of each
 * enemy to its place (`entry`) and in how many flights the block comes (`flights`). All are pure functions of the
 * group, the place in the block and the tick.
 */

/** A member of a block: its column and row in the block, the side from which it comes, and its time in its state. */
export type InBlock = { column: number; row: number; side: Side; stateTicks: number };

/**
 * The ways in take more or less time than the way from the corners. The ways "snake" and "loop" go at one speed:
 * thus the members of a flight stay one line. The others are fast at first and slow at the end.
 */
const EVEN_SPEED: Record<BlockEntry, boolean> = {
  corners: false,
  snake: true,
  rain: false,
  loop: true,
};
const ENTRY_TIME: Record<BlockEntry, number> = { corners: 1, snake: 1.7, rain: 0.8, loop: 1.6 };

/**
 * The rings of the formation "ring" are ellipses, wider than high: thus 40 ants fit in the field. `RING_GAP` is the
 * distance between two rings from top to bottom, `RING_WIDE` the ratio of width to height, and `RING_SPACING` the
 * least distance of two places in a ring.
 */
const RING_GAP = 70;
const RING_WIDE = 1.6;
const RING_SPACING = 80;
/** A ring turns one time in this time per ring from the middle: the outer rings turn slower. */
const RING_TURN_SECONDS = 9;

/** The length of the ellipse of ring number `ring` (1 is the inner ring), after Ramanujan. */
function ringLength(ring: number): number {
  const high = RING_GAP * ring;
  const wide = high * RING_WIDE;
  return Math.PI * (3 * (wide + high) - Math.sqrt((3 * wide + high) * (wide + 3 * high)));
}

/** The middle of a block from left to right, in columns. */
const middleOf = (block: AntGroup): number => (block.columns - 1) / 2;

/**
 * The number of places in each ring of the formation "ring", from the inner ring out. There are as few rings as
 * possible, and an outer ring has more places, in the ratio of its radius.
 */
export function ringCounts(count: number): number[] {
  let rings = 1;
  let room = 0;
  for (;;) {
    room += Math.floor(ringLength(rings) / RING_SPACING);
    if (room >= count) break;
    rings += 1;
  }
  const weight = (rings * (rings + 1)) / 2;
  const counts: number[] = [];
  let before = 0;
  for (let ring = 1; ring <= rings; ring++) {
    const upTo = Math.round((count * ((ring * (ring + 1)) / 2)) / weight);
    counts.push(upTo - before);
    before = upTo;
  }
  return counts;
}

/** The place of number `slot` in the formation "ring", around the point (0, 0), at a tick. */
function ringPlace(slot: number, count: number, tick: number): Point {
  const counts = ringCounts(count);
  let first = 0;
  let ring = 0;
  while (slot >= first + (counts[ring] ?? 0)) {
    first += counts[ring] ?? 0;
    ring += 1;
  }
  const high = RING_GAP * (ring + 1);
  // The rings turn in turns to the left and to the right.
  const turn =
    ((ring % 2 === 0 ? 1 : -1) * 2 * Math.PI * tick * TICK_SECONDS) /
    (RING_TURN_SECONDS * (ring + 1));
  const angle = Math.PI / 2 + (2 * Math.PI * (slot - first)) / (counts[ring] ?? 1) + turn;
  return { x: Math.cos(angle) * high * RING_WIDE, y: Math.sin(angle) * high };
}

/** The place of a member in the shape of its formation, with no sway. The middle of the block is at x = 0. */
function shapePlace(block: AntGroup, member: InBlock, tick: number): Point {
  const middle = middleOf(block);
  const fromMiddle = member.column - middle;
  const top = block.top - member.row * block.spacingY;
  const center = block.top - ((block.rows - 1) * block.spacingY) / 2;
  switch (block.formation) {
    case "block":
      return { x: fromMiddle * block.spacingX, y: top };
    case "wedge": {
      // A V that points down at Seven: the middle columns hang lower.
      const dip = block.spacingY * 0.35;
      return {
        x: fromMiddle * block.spacingX,
        y: top - (middle - Math.abs(fromMiddle)) * dip - block.spacingY * 0.5,
      };
    }
    case "wings": {
      // Two closer halves with a gap in the middle. The outer columns are a little higher.
      const side = fromMiddle < 0 ? -1 : 1;
      return {
        x: fromMiddle * block.spacingX * 0.85 + side * block.spacingX * 0.9,
        y: top + Math.abs(fromMiddle) * block.spacingY * 0.12 - block.spacingY * 0.25,
      };
    }
    case "ring": {
      const ring = ringPlace(
        member.row * block.columns + member.column,
        block.columns * block.rows,
        tick,
      );
      return { x: ring.x, y: center + ring.y };
    }
  }
}

/** The place of a member in its formation at a tick. The block moves to the left and to the right. */
export function placeOf(block: AntGroup, member: InBlock, tick: number): Point {
  const sway =
    Math.sin((2 * Math.PI * tick * TICK_SECONDS) / block.swaySeconds) * block.swayDistance;
  const shape = shapePlace(block, member, tick);
  return { x: shape.x + sway, y: shape.y };
}

/** The top corner out of the field at a side. */
function cornerOf(side: Side): Point {
  return { x: side * (FIELD.width / 2 + 120), y: FIELD.height / 2 + 80 };
}

/** A point on a cubic Bezier curve. `part` goes from 0 to 1. */
function bezier(from: Point, first: Point, second: Point, to: Point, part: number): Point {
  const rest = 1 - part;
  const a = rest * rest * rest;
  const b = 3 * rest * rest * part;
  const c = 3 * rest * part * part;
  const d = part * part * part;
  return {
    x: a * from.x + b * first.x + c * second.x + d * to.x,
    y: a * from.y + b * first.y + c * second.y + d * to.y,
  };
}

/** A soft step from 0 to 1 while `value` goes from 0 to 1. */
function smooth(value: number): number {
  const clamped = Math.min(Math.max(value, 0), 1);
  return clamped * clamped * (3 - 2 * clamped);
}

/** The middle of the loop of the way "loop", and its radius. */
const loopOf = (side: Side): { middle: Point; radius: number } => ({
  middle: { x: side * 260, y: 0 },
  radius: 150,
});

/** The way "snake" goes this far across the field. */
const SNAKE_LENGTH = (FIELD.width + 100) * 0.8;

/** The start of the way "snake": out of the field at the side edge, high up. */
const snakeStart = (side: Side): Point => ({ x: side * (FIELD.width / 2 + 120), y: 250 });

/** The start of the way "rain": out of the field over the place. */
const rainStart = (place: Point): Point => ({ x: place.x, y: FIELD.height / 2 + 80 });

/**
 * The point of a member on its way in. `part` goes from 0 (the start out of the field) to 1 (its place).
 * - "corners": from its top corner, it dives down into the field, then it climbs to its place.
 * - "snake": all members of a flight come from one side edge on the same wavy line, one after the other as a long
 *   chain. Each one leaves the line to its place a little before the line is over its place.
 * - "rain": straight down from over its place, with a small swing.
 * - "loop": from its top corner, a full loop in the field at its side, then up to its place.
 */
function entryPoint(block: AntGroup, member: InBlock, place: Point, part: number): Point {
  const side = member.side;
  switch (block.entry) {
    case "corners":
      return bezier(
        cornerOf(side),
        { x: side * 450, y: -480 },
        { x: place.x - side * 150, y: place.y - 380 },
        place,
        part,
      );
    case "snake": {
      const start = snakeStart(side);
      const across = side * SNAKE_LENGTH;
      const line = {
        x: start.x - across * part,
        y: start.y - 150 * Math.sin(2 * Math.PI * 1.25 * part),
      };
      // It leaves the line a little before the line is over its place: near places early, far places late.
      const over = (start.x - place.x) / across;
      const from = Math.min(Math.max(over - 0.2, 0.1), 0.6);
      const leave = smooth((part - from) / (1 - from));
      return {
        x: line.x + (place.x - line.x) * leave,
        y: line.y + (place.y - line.y) * leave,
      };
    }
    case "rain": {
      const start = rainStart(place);
      return {
        x: place.x + 18 * Math.sin(part * Math.PI * 3) * (1 - part),
        y: start.y + (place.y - start.y) * part,
      };
    }
    case "loop": {
      const { middle, radius } = loopOf(side);
      // The top of the loop. A member that comes from the left flies through it to the right, and back.
      const top = { x: middle.x, y: middle.y + radius };
      if (part < 0.3) {
        return bezier(
          cornerOf(side),
          { x: side * 600, y: 250 },
          { x: top.x + side * 250, y: top.y },
          top,
          part / 0.3,
        );
      }
      if (part < 0.65) {
        const angle = Math.PI / 2 + side * 2 * Math.PI * ((part - 0.3) / 0.35);
        return {
          x: middle.x + Math.cos(angle) * radius,
          y: middle.y + Math.sin(angle) * radius,
        };
      }
      return bezier(
        top,
        { x: top.x - side * 250, y: top.y },
        { x: place.x, y: place.y - 200 },
        place,
        (part - 0.65) / 0.35,
      );
    }
  }
}

/** The start of the way in of a member, out of the field. It waits there. */
export function entryStart(block: AntGroup, member: InBlock, place: Point): Point {
  return entryPoint(block, member, place, 0);
}

/** The time of the way in of one member, in ticks. */
const entryTicksOf = (block: AntGroup): number =>
  ticksOf(block.entrySeconds * ENTRY_TIME[block.entry]);

/**
 * The point of a member on its way in, in the state "entering". `arrived` is true at the end of the way: then the
 * member takes its place in the formation.
 */
export function entryOf(
  block: AntGroup,
  member: InBlock,
  place: Point,
): { point: Point; arrived: boolean } {
  const entryTicks = entryTicksOf(block);
  const done = Math.min(member.stateTicks / entryTicks, 1);
  const rest = 1 - done;
  return {
    point: entryPoint(block, member, place, EVEN_SPEED[block.entry] ? done : 1 - rest * rest),
    arrived: member.stateTicks >= entryTicks,
  };
}

/** A place in a block, with the start of its way in and its delay. */
export type BlockStart = {
  column: number;
  row: number;
  side: Side;
  /** The place out of the field where it waits. */
  corner: Point;
  delayTicks: number;
};

/** The flight of a row: the rows of the block split into `flights` groups, from the top. */
const flightOf = (block: AntGroup, row: number, flights: number): number =>
  Math.floor((row * flights) / block.rows);

/**
 * The places of a block, with the order of their start.
 * - The block comes in `flights` flights, one after the other. Each flight is some rows of the block, from the top.
 * - "corners": in each flight, row by row, and in each row the outer column first at each corner.
 * - "loop": as "corners": each half of the block from its own corner, and the two loops are mirror pictures.
 * - "snake": each flight comes from one side, in turns from the left and from the right. The members with the
 *   farthest places come first.
 * - "rain": column by column from one side, in turns from the left and from the right.
 */
export function blockStarts(block: AntGroup): BlockStart[] {
  const flights = Math.min(Math.max(Math.round(block.flights), 1), block.rows);
  const half = block.columns / 2;
  // In the chain of the way "snake", the members need more room: they go one after the other on one line.
  const gap = block.entryGapSeconds * (block.entry === "snake" ? 1.4 : 1);
  type Draft = Omit<BlockStart, "delayTicks"> & { flight: number; order: number };
  const drafts: Draft[] = [];
  for (let row = 0; row < block.rows; row++) {
    const flight = flightOf(block, row, flights);
    const firstRow = Math.ceil((flight * block.rows) / flights);
    const rows = Math.ceil(((flight + 1) * block.rows) / flights) - firstRow;
    const inFlight = row - firstRow;
    const flightSide: Side = flight % 2 === 0 ? -1 : 1;
    for (let column = 0; column < block.columns; column++) {
      const cornerSide: Side = column < half ? -1 : 1;
      // Its rank from the far side of its flight: 0 is the farthest column.
      const fromFar = flightSide < 0 ? block.columns - 1 - column : column;
      let side = flightSide;
      let order = fromFar * rows + inFlight;
      switch (block.entry) {
        case "corners":
        case "loop":
          side = cornerSide;
          order = inFlight * Math.ceil(half) + (side < 0 ? column : block.columns - 1 - column);
          break;
        case "rain":
          order = 2 * (block.columns - 1 - fromFar) + inFlight * 0.6;
          break;
        case "snake":
          break;
      }
      const member: InBlock = { column, row, side, stateTicks: 0 };
      const corner = entryStart(block, member, placeOf(block, member, 0));
      drafts.push({ column, row, side, corner, flight, order });
    }
  }
  // Each flight starts when the last member of the flight before it is near its place.
  const starts: number[] = [];
  let start = 0;
  for (let flight = 0; flight < flights; flight++) {
    starts.push(start);
    const last = Math.max(
      ...drafts.filter((draft) => draft.flight === flight).map((draft) => draft.order),
    );
    start += last * gap + block.entrySeconds * ENTRY_TIME[block.entry] * 0.7;
  }
  return drafts.map(({ flight, order, ...rest }) => ({
    ...rest,
    delayTicks: ticksOf((starts[flight] ?? 0) + order * gap),
  }));
}
