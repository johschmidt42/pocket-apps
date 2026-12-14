import { clamp, smooth } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { alongPath, samplePath, type SampledPath } from "./paths.ts";
import type { Side } from "./state.ts";

/**
 * Three ways in of a block for the pond (chapter 4, 2026-12-14): "surface", "whirlpool" and "skipping". `formations.ts`
 * uses them. `part` goes from 0 (the start) to 1 (the place).
 */

/**
 * "surface": each member comes up out of the water at its own place. First two soft rings and a dark shade show the
 * place (the warning), then its body breaks the surface with a splash. The block comes as a wave from its middle:
 * `perRoom` gaps later for each room from the middle.
 * - `rises`: until this part of its time, it waits deep in the water under its rings. Then it rises.
 * - `rings`: the parts of its time at which a ring shows.
 */
export const SURFACE = {
  rises: 0.45,
  rings: [0.02, 0.3],
  breaks: 0.72,
  perRoom: 1.5,
  splash: 0.62,
};

/** The depth of a member on the way "surface": 1 is deep in the water, 0 is on the surface. */
export function surfaceDepth(part: number): number {
  const { rises } = SURFACE;
  return 1 - smooth((part - rises) / (1 - rises));
}

/**
 * "whirlpool": the block comes in three arms that wind around the middle of the field in an ever narrower funnel. At the
 * eye, each member is thrown out to its place. The eye itself stays empty: there, Seven is safe, as in the eye of a
 * storm.
 * - `from`, `to`: the radius at the start (out of the field) and at the eye. `turns`: the turns between them.
 * - `wide`, `high`: the funnel is wider than high, as the field.
 * - `leave`: at this part of its time, a member leaves the funnel.
 */
export const WHIRLPOOL = {
  middle: { x: 0, y: -50 },
  from: 1000,
  to: 190,
  turns: 1.3,
  wide: 1.12,
  high: 0.86,
  arms: 3,
  leave: 0.84,
};

const WHIRL_ARMS: SampledPath[] = Array.from({ length: WHIRLPOOL.arms }, (_, arm) => {
  const { middle, from, to, turns, wide, high, arms } = WHIRLPOOL;
  const steps = 40;
  return samplePath(
    Array.from({ length: steps + 1 }, (_, step) => {
      const part = step / steps;
      const radius = from * (to / from) ** part;
      const angle = 2 * Math.PI * (arm / arms - turns * part) + 0.5;
      return {
        x: middle.x + Math.cos(angle) * radius * wide,
        y: middle.y + Math.sin(angle) * radius * high,
      };
    }),
  );
});

/**
 * The end of a long way in: from the end of the path on a soft curve to the place, as a body that is thrown off the path.
 * `part`: from 0 (the end of the path) to 1 (the place).
 */
export function offPath(end: Point, before: Point, place: Point, part: number): Point {
  const ahead = { x: end.x + (end.x - before.x) * 3, y: end.y + (end.y - before.y) * 3 };
  const t = smooth(part);
  const rest = 1 - t;
  return {
    x: rest * rest * end.x + 2 * rest * t * ahead.x + t * t * place.x,
    y: rest * rest * end.y + 2 * rest * t * ahead.y + t * t * place.y,
  };
}

/**
 * The place of a member in the whirlpool: its arm and its number in the arm. The arms take the left, the middle and the
 * right columns: each arm throws its members to the side to which it turns.
 */
export function inWhirlpool(
  { columns }: { columns: number },
  { column, row }: { column: number; row: number },
): { arm: number; order: number } {
  const { arms } = WHIRLPOOL;
  const third = Math.floor((column * arms) / columns);
  const first = Math.ceil((third * columns) / arms);
  const inRow = Math.ceil(((third + 1) * columns) / arms) - first;
  return { arm: ARM_OF[third] ?? 0, order: row * inRow + column - first };
}

/** The arm of the left, the middle and the right columns. The first arm ends at the bottom and turns to the left. */
const ARM_OF = [0, 2, 1];

/** A point as its angle and its distance around the eye of the whirlpool. */
function around({ x, y }: Point): { angle: number; radius: number } {
  const { middle, wide, high } = WHIRLPOOL;
  const dx = (x - middle.x) / wide;
  const dy = (y - middle.y) / high;
  return { angle: Math.atan2(dy, dx), radius: Math.hypot(dx, dy) };
}

/** The point of a member of an arm on the way "whirlpool". */
export function whirlpoolPoint(arm: number, place: Point, part: number): Point {
  const path = WHIRL_ARMS[arm] ?? { points: [], lengths: [] };
  const { leave } = WHIRLPOOL;
  if (part <= leave) return alongPath(path, part / leave);
  // It goes on around the eye in its way, and out to the distance of its place: so it never crosses the eye.
  const end = around(alongPath(path, 1));
  const there = around(place);
  const full = 2 * Math.PI;
  // How far it still turns (the whirlpool turns clockwise): from a quarter back to three quarters on.
  const turn = ((((end.angle - there.angle + full / 4) % full) + full) % full) - full / 4;
  const out = (part - leave) / (1 - leave);
  // It starts at the speed of the funnel and gets slower.
  const angle = end.angle - turn * (1 - (1 - out) ** 2);
  const radius = end.radius + (there.radius - end.radius) * smooth(out);
  const { middle, wide, high } = WHIRLPOOL;
  return {
    x: middle.x + Math.cos(angle) * radius * wide,
    y: middle.y + Math.sin(angle) * radius * high,
  };
}

/**
 * "skipping": flat stones that a child throws over the pond. `packet` members fly close together as one stone, from the
 * left and from the right in turns. The stone touches the water some times (`hops`: the length of each hop in field
 * units): each hop is shorter and lower than the one before it, and each touch makes rings. After the last touch, the
 * stone breaks apart, and each member flies up to its place.
 * - `low`: the height of the line of the stones from the left and from the right: they pass each other.
 * - `arc`: the height of the first hop.
 * - `apart`: two stones from one side are this many rooms apart: the player sees each stone for itself.
 * - `leave`: at this part of its time, a member leaves the stone.
 */
export const SKIPPING = {
  packet: 5,
  hops: [470, 400, 300, 200],
  low: { left: -300, right: -110 },
  arc: 160,
  apart: 4.4,
  leave: 0.74,
};

/** The places of the members in a stone, in rooms from its middle: three in front and two behind, as a flat stone. */
const STONE: readonly Point[] = [
  { x: 0, y: 0 },
  { x: -0.95, y: 0.36 },
  { x: 0.95, y: 0.36 },
  { x: -0.55, y: -0.62 },
  { x: 0.55, y: -0.62 },
];
const HOPS_LENGTH = SKIPPING.hops.reduce((sum, hop) => sum + hop, 0);

/** The least time between two stones, in seconds: they come in turns from the two sides. `seconds`: the time of the way. */
export const stoneGap = (room: number, seconds: number): number =>
  (SKIPPING.apart * room * SKIPPING.leave * seconds) / HOPS_LENGTH / 2;

/** The parts of the time of the way at which the stone touches the water. */
export const TOUCHES: readonly number[] = SKIPPING.hops.map(
  (_, index) =>
    (SKIPPING.leave * SKIPPING.hops.slice(0, index + 1).reduce((sum, hop) => sum + hop, 0)) /
    HOPS_LENGTH,
);

/** The side from which the stone of a member comes. */
export const stoneSide = (slot: number): Side =>
  Math.floor(slot / SKIPPING.packet) % 2 === 0 ? -1 : 1;

/** The middle of a stone at a part of its way over the water (0 to 1). */
function stoneAt(side: Side, part: number): Point {
  const { hops, low, arc } = SKIPPING;
  let way = clamp(part, 0, 1) * HOPS_LENGTH;
  const x = side * (FIELD.width / 2 + 130 - way);
  let hop = 0;
  while (hop < hops.length - 1 && way > (hops[hop] ?? 0)) {
    way -= hops[hop] ?? 0;
    hop += 1;
  }
  const length = hops[hop] ?? 1;
  const at = clamp(way / length, 0, 1);
  const height = arc * (length / (hops[0] ?? 1)) ** 1.6 * 4 * at * (1 - at);
  return { x, y: (side < 0 ? low.left : low.right) + height };
}

/** The point of the member number `slot` on the way "skipping". `room`: the room of its kind. */
export function skippingPoint(slot: number, place: Point, room: number, part: number): Point {
  const side = stoneSide(slot);
  const seat = STONE[slot % SKIPPING.packet] ?? { x: 0, y: 0 };
  const { leave } = SKIPPING;
  const stone = stoneAt(side, part / leave);
  const point = { x: stone.x + seat.x * room, y: stone.y + seat.y * room };
  if (part <= leave) return point;
  // The last touch throws it up: on a bow to its place.
  const t = smooth(((part - leave) / (1 - leave)) * 0.5 + 0.5) * 2 - 1;
  const rest = 1 - t;
  const ahead = { x: point.x - side * 160, y: point.y + 200 };
  return {
    x: rest * rest * point.x + 2 * rest * t * ahead.x + t * t * place.x,
    y: rest * rest * point.y + 2 * rest * t * ahead.y + t * t * place.y,
  };
}
