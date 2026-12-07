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
 * The numbers of each way in:
 * - `time`: its time, as a part of `entrySeconds`.
 * - `evenSpeed`: true if the member goes at one speed. Then the members of a flight stay on one line. Else the
 *   member is fast at first and slow at the end.
 * - `gap`: the time between the starts of two members, as a part of `entryGapSeconds`. In the chain of the way
 *   "snake", the members need more room.
 */
const ENTRY: Record<BlockEntry, { time: number; evenSpeed: boolean; gap: number }> = {
  corners: { time: 1, evenSpeed: false, gap: 1 },
  snake: { time: 1.7, evenSpeed: true, gap: 1.4 },
  rain: { time: 0.8, evenSpeed: false, gap: 1 },
  loop: { time: 1.6, evenSpeed: true, gap: 1 },
  swoop: { time: 3.2, evenSpeed: true, gap: 1.2 },
  spiral: { time: 3.4, evenSpeed: true, gap: 1.2 },
  zigzag: { time: 3.8, evenSpeed: true, gap: 1.2 },
};

/** The long ways in: each member follows one long path through the field, and takes its place only at its end. */
type PathEntry = Extract<BlockEntry, "swoop" | "spiral" | "zigzag">;

/** The middle of the spiral of the way "spiral". */
const SPIRAL_MIDDLE: Point = { x: 0, y: -30 };

/**
 * The paths of the long ways in, for a member from the left side (a member from the right flies the mirror picture),
 * and the part of the way at which the member leaves the path for its place (the user's wish, 2026-12-07: the ants fly
 * complex paths first and take their places very late).
 * - "swoop": from the top corner deep down past Seven, across the field, in a wide curve up again, and to the middle.
 * - "spiral": from over the middle, around the middle of the field in a spiral that gets smaller, up to the middle.
 * - "zigzag": across the field and back, lower each time, then up through the middle.
 */
const PATH_POINTS: Record<PathEntry, { points: Point[]; leave: number }> = {
  swoop: {
    points: [
      { x: -920, y: 300 },
      { x: -600, y: 120 },
      { x: -300, y: -190 },
      { x: 0, y: -310 },
      { x: 300, y: -260 },
      { x: 560, y: -60 },
      { x: 560, y: 160 },
      { x: 300, y: 260 },
      { x: 0, y: 220 },
    ],
    leave: 0.86,
  },
  spiral: {
    points: [
      { x: -60, y: 560 },
      ...Array.from({ length: 17 }, (_, step) => {
        const angle = Math.PI / 2 + (step / 16) * 2 * Math.PI;
        const radius = 330 - (step / 16) * 150;
        return {
          x: SPIRAL_MIDDLE.x + Math.cos(angle) * radius * 1.35,
          y: SPIRAL_MIDDLE.y + Math.sin(angle) * radius,
        };
      }),
    ],
    leave: 0.88,
  },
  zigzag: {
    points: [
      { x: -920, y: 330 },
      { x: 450, y: 260 },
      { x: 590, y: 150 },
      { x: -450, y: 60 },
      { x: -590, y: -60 },
      { x: 450, y: -150 },
      { x: 590, y: -260 },
      { x: 200, y: -260 },
      { x: 0, y: -90 },
      { x: 0, y: 120 },
    ],
    leave: 0.86,
  },
};

/**
 * A path through its points, as a smooth curve (Catmull-Rom) of many short steps, with the length along it at each
 * point: the members fly it at one speed.
 */
type SampledPath = { points: Point[]; lengths: number[] };

function samplePath(through: Point[]): SampledPath {
  const points: Point[] = [];
  for (let index = 0; index < through.length - 1; index++) {
    const before = through[index - 1] ?? through[index] ?? { x: 0, y: 0 };
    const from = through[index] ?? before;
    const to = through[index + 1] ?? from;
    const after = through[index + 2] ?? to;
    for (let step = 0; step < 16; step++) {
      const t = step / 16;
      const t2 = t * t;
      const t3 = t2 * t;
      const along = (a: number, b: number, c: number, d: number) =>
        0.5 *
        (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      points.push({
        x: along(before.x, from.x, to.x, after.x),
        y: along(before.y, from.y, to.y, after.y),
      });
    }
  }
  points.push(through[through.length - 1] ?? { x: 0, y: 0 });
  const lengths = [0];
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1] ?? { x: 0, y: 0 };
    const to = points[index] ?? from;
    lengths.push((lengths[index - 1] ?? 0) + Math.hypot(to.x - from.x, to.y - from.y));
  }
  return { points, lengths };
}

const SAMPLED: Record<PathEntry, SampledPath> = {
  swoop: samplePath(PATH_POINTS.swoop.points),
  spiral: samplePath(PATH_POINTS.spiral.points),
  zigzag: samplePath(PATH_POINTS.zigzag.points),
};

/** The point at the part `part` (0 to 1) of the length of a path. */
function alongPath(path: SampledPath, part: number): Point {
  const total = path.lengths[path.lengths.length - 1] ?? 0;
  const wanted = clamp(part, 0, 1) * total;
  let index = 1;
  while (index < path.lengths.length - 1 && (path.lengths[index] ?? 0) < wanted) index += 1;
  const before = path.lengths[index - 1] ?? 0;
  const span = (path.lengths[index] ?? before) - before;
  const from = path.points[index - 1] ?? { x: 0, y: 0 };
  const to = path.points[index] ?? from;
  const t = span <= 0 ? 0 : (wanted - before) / span;
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

/**
 * The point of a member on a long way in: on the path (mirrored for a member from the right), then from the end of
 * the path on a soft curve to its place.
 */
function pathEntryPoint(entry: PathEntry, side: Side, place: Point, part: number): Point {
  const { leave } = PATH_POINTS[entry];
  const mirror = (point: Point): Point => ({ x: -side * point.x, y: point.y });
  if (part <= leave) return mirror(alongPath(SAMPLED[entry], part / leave));
  const end = mirror(alongPath(SAMPLED[entry], 1));
  const before = mirror(alongPath(SAMPLED[entry], 0.97));
  const ahead = { x: end.x + (end.x - before.x) * 3, y: end.y + (end.y - before.y) * 3 };
  const t = smooth((part - leave) / (1 - leave));
  const rest = 1 - t;
  return {
    x: rest * rest * end.x + 2 * rest * t * ahead.x + t * t * place.x,
    y: rest * rest * end.y + 2 * rest * t * ahead.y + t * t * place.y,
  };
}

/** `value`, but not less than `least` and not more than `most`. */
const clamp = (value: number, least: number, most: number): number =>
  Math.min(Math.max(value, least), most);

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
  // One ring turns to the left, the next ring to the right.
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
      // The middle column of an odd block stays in the middle of the gap.
      const side = Math.sign(fromMiddle);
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
      // A small block (with few rows) has its middle high: the outer ring stays under the top edge.
      const outer = RING_GAP * ringCounts(block.columns * block.rows).length;
      return { x: ring.x, y: Math.min(center, FIELD.height / 2 - 40 - outer) + ring.y };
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
  const clamped = clamp(value, 0, 1);
  return clamped * clamped * (3 - 2 * clamped);
}

/** The middle of the loop of the way "loop", and its radius. */
const loopAt = (side: Side): { middle: Point; radius: number } => ({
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
 * - "swoop", "spiral", "zigzag": the long ways in (`PATH_POINTS`).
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
      const from = clamp(over - 0.2, 0.1, 0.6);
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
      const { middle, radius } = loopAt(side);
      // The top of the loop. A member that comes from the left flies through it to the right, and back.
      const loopTop = { x: middle.x, y: middle.y + radius };
      if (part < 0.3) {
        return bezier(
          cornerOf(side),
          { x: side * 600, y: 250 },
          { x: loopTop.x + side * 250, y: loopTop.y },
          loopTop,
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
        loopTop,
        { x: loopTop.x - side * 250, y: loopTop.y },
        { x: place.x, y: place.y - 200 },
        place,
        (part - 0.65) / 0.35,
      );
    }
    case "swoop":
    case "spiral":
    case "zigzag":
      return pathEntryPoint(block.entry, side, place, part);
  }
}

/** The start of the way in of a member, out of the field. It waits there. */
export function entryStart(block: AntGroup, member: InBlock, place: Point): Point {
  return entryPoint(block, member, place, 0);
}

/** The time of the way in of one member, in ticks. */
const entryTicksOf = (block: AntGroup): number =>
  ticksOf(block.entrySeconds * ENTRY[block.entry].time);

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
    point: entryPoint(block, member, place, ENTRY[block.entry].evenSpeed ? done : 1 - rest * rest),
    arrived: member.stateTicks >= entryTicks,
  };
}

/** A place in a block, with the start of its way in and its delay. */
export type BlockStart = {
  column: number;
  row: number;
  side: Side;
  /** The start of its way in, out of the field. It waits there. */
  start: Point;
  delayTicks: number;
};

/**
 * The places of a block, with the order of their start.
 * - The block comes in `flights` flights, one after the other. Each flight is some rows of the block, from the top.
 * - "corners": in each flight, row by row, and in each row the outer column first at each corner.
 * - "loop": as "corners": each half of the block from its own corner, and the two loops are mirror pictures.
 * - "snake": each flight comes from one side, in turns from the left and from the right. The members with the
 *   farthest places come first.
 * - "rain": column by column from one side, in turns from the left and from the right.
 * - "swoop", "spiral": as "corners": each half of the block on its own path, as mirror pictures that cross.
 * - "zigzag": as "snake": each flight from one side.
 */
export function blockStarts(block: AntGroup): BlockStart[] {
  const flights = clamp(Math.round(block.flights), 1, block.rows);
  const gap = block.entryGapSeconds * ENTRY[block.entry].gap;
  // Each member with its flight, its row in the flight and its place at the start. The side and the order come from
  // the place, not from the column: in a ring, the column says nothing about the place.
  type Member = { column: number; row: number; flight: number; inFlight: number; place: Point };
  const members: Member[] = [];
  for (let row = 0; row < block.rows; row++) {
    // The rows of the block split into `flights` groups, from the top.
    const flight = Math.floor((row * flights) / block.rows);
    const inFlight = row - Math.ceil((flight * block.rows) / flights);
    for (let column = 0; column < block.columns; column++) {
      const place = placeOf(block, { column, row, side: -1, stateTicks: 0 }, 0);
      members.push({ column, row, flight, inFlight, place });
    }
  }
  const flightSide = (member: Member): Side => (member.flight % 2 === 0 ? -1 : 1);
  const cornerSide = (member: Member): Side => (member.place.x <= 0 ? -1 : 1);
  const sideOf = (member: Member): Side => {
    switch (block.entry) {
      case "corners":
      case "loop":
      case "swoop":
      case "spiral":
        return cornerSide(member);
      case "snake":
      case "rain":
      case "zigzag":
        return flightSide(member);
    }
  };
  /** The rank of a member among the members that `same` gives, in the order of `before`. */
  const rankOf = (
    member: Member,
    same: (other: Member) => boolean,
    before: (a: Member, b: Member) => number,
  ): number => members.filter(same).sort(before).indexOf(member);
  const orderOf = (member: Member): number => {
    const side = sideOf(member);
    switch (block.entry) {
      case "corners":
      case "loop":
      case "swoop":
      case "spiral":
        // Row by row, and in each row the outer member first at each corner.
        return rankOf(
          member,
          (other) => other.flight === member.flight && sideOf(other) === side,
          (a, b) => a.inFlight - b.inFlight || Math.abs(b.place.x) - Math.abs(a.place.x),
        );
      case "snake":
      case "zigzag":
        // The farthest place first.
        return rankOf(
          member,
          (other) => other.flight === member.flight,
          (a, b) => side * (a.place.x - b.place.x) || a.inFlight - b.inFlight,
        );
      case "rain": {
        // Column by column from the side of its flight.
        const xs = members
          .filter((other) => other.flight === member.flight)
          .map((other) => other.place.x);
        const near = side < 0 ? Math.min(...xs) : Math.max(...xs);
        return (2 * Math.abs(member.place.x - near)) / block.spacingX + member.inFlight * 0.6;
      }
    }
  };
  const drafts = members.map((member) => {
    const side = sideOf(member);
    const start = entryStart(block, { ...member, side, stateTicks: 0 }, member.place);
    return {
      column: member.column,
      row: member.row,
      side,
      start,
      flight: member.flight,
      order: orderOf(member),
    };
  });
  // A flight starts when the last member of the flight before it has done 70 % of its way in.
  const starts: number[] = [];
  let start = 0;
  for (let flight = 0; flight < flights; flight++) {
    starts.push(start);
    const last = Math.max(
      ...drafts.filter((draft) => draft.flight === flight).map((draft) => draft.order),
    );
    start += last * gap + block.entrySeconds * ENTRY[block.entry].time * 0.7;
  }
  return drafts.map(({ flight, order, ...rest }) => ({
    ...rest,
    delayTicks: ticksOf((starts[flight] ?? 0) + order * gap),
  }));
}
