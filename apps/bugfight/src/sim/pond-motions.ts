import { clamp, smooth } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import type { Extent } from "./motions.ts";

/**
 * Three motions of a block for the pond (chapter 4, 2026-12-14): "ringwave", "tide" and "current". `motions.ts` uses them.
 * Each one takes the members only apart, never together: thus two members keep the room that they have in the shape.
 * `side` and `down` are the room of the block to each side and down (`sideRoom()` and `downRoom()`).
 */
export type Room = { side: number; down: number };

/**
 * "ringwave": a stone fell into the water. Rings run from the middle of the block to its edge (`speed`, one every
 * `everySeconds`), and each member steps outward and back when a ring passes it. `long` is the length of the part of a
 * ring that moves a member. The whole block is larger by `grow`: so a member that stands outside of the ring keeps its
 * room to the one that the ring carries to it.
 */
export const RINGWAVE = { everySeconds: 2.1, speed: 330, long: 400, grow: 0.3 };

export function inRingwave(shape: Point, extent: Extent, room: Room, seconds: number): Point {
  const { everySeconds, speed, long, grow } = RINGWAVE;
  const high = (extent.highest - extent.lowest) / 2;
  const larger = Math.min(
    grow,
    room.side / (extent.halfWidth + long / Math.PI),
    room.down / (2 * high + (2 * long) / Math.PI),
  );
  // A step of this length is nowhere steeper than the block is larger.
  const step = (larger * long) / Math.PI;
  const dx = shape.x - extent.middle.x;
  const dy = shape.y - extent.middle.y;
  const radius = Math.hypot(dx, dy);
  const apart = everySeconds * speed;
  const at = (((seconds * speed - radius) % apart) + apart) % apart;
  const out = at < long ? step * (0.5 - 0.5 * Math.cos((2 * Math.PI * at) / long)) : 0;
  const scale = 1 + larger + (radius > 0 ? out / radius : 0);
  // The middle comes lower: the highest member stays at its height also when a ring lifts it.
  const middleY = extent.highest - high * (1 + larger) - step;
  return { x: extent.middle.x + dx * scale, y: middleY + dy * scale };
}

/**
 * "tide": the block flows to one side of the field, piles up there, and flows back. The members at the front leave first
 * and arrive first (`lag`): in the flow, the block is long. At the side, the next ones push into it, and the block gets
 * higher, down to Seven (`pile`, as a part of its height; `deepest` at most).
 */
export const TIDE = { flowSeconds: 2, lag: 0.9, pileSeconds: 1.1, pile: 0.75, deepest: 150 };

export function inTide(shape: Point, extent: Extent, room: Room, seconds: number): Point {
  const { flowSeconds, lag, pileSeconds, pile, deepest } = TIDE;
  const half = flowSeconds + lag + pileSeconds;
  // It starts at the left side of the field, in the middle of its first pile.
  const at = seconds + pileSeconds / 2;
  const turn = Math.floor(at / half);
  const way = turn % 2 === 0 ? 1 : -1;
  const into = at - turn * half - pileSeconds;
  const across = clamp((shape.x - extent.middle.x) / Math.max(extent.halfWidth, 1), -1, 1);
  // How many seconds after the first one it leaves: the one at the front of the flow is the first.
  const later = ((1 - way * across) / 2) * lag;
  const flowed = smooth((into - later) / flowSeconds);
  const high = Math.max(extent.highest - extent.lowest, 1);
  // The pile is highest in the middle of its time.
  const left = into < 0 ? -into / pileSeconds : 0;
  const sinks =
    smooth(clamp((into - lag - flowSeconds * 0.6) / (flowSeconds * 0.4), 0, 1)) * 0.6 +
    (into < 0 ? 0.6 * smooth(Math.min(left * 4, 1)) + 0.4 * Math.sin(Math.PI * left) ** 2 : 0);
  const larger = Math.min(pile, Math.min(room.down, deepest) / high) * clamp(sinks, 0, 1);
  return {
    x: shape.x + way * room.side * (2 * flowed - 1),
    y: extent.highest + (shape.y - extent.highest) * (1 + larger),
  };
}

/**
 * "current": the block streams along a lying S through the field and back (`seconds`, `high`), as reeds in a brook. Its
 * lowest row goes first, and each row follows the row under it `lag` seconds later: the block bends. A shape without
 * rows bends less: each member follows the ones under it, and the shape is larger by `grow`. So the ones that slide past
 * each other keep their room.
 */
export const CURRENT = { seconds: 5.6, lag: 0.42, high: 38, grow: 0.22 };

/** `rowsUnder`: the number of rows under the member, or null for a shape without straight rows. */
export function inCurrent(
  shape: Point,
  extent: Extent,
  room: Room,
  rowsUnder: number | null,
  seconds: number,
): Point {
  const { lag, high, grow } = CURRENT;
  const turn = (2 * Math.PI) / CURRENT.seconds;
  const drop = Math.min(high, room.down / 4);
  const bow = -drop + drop * Math.sin(Math.PI * Math.sin(turn * seconds));
  if (rowsUnder !== null) {
    return {
      x: shape.x + room.side * Math.sin(turn * (seconds - rowsUnder * lag)),
      y: shape.y + bow,
    };
  }
  const tall = Math.max(extent.highest - extent.lowest, 1);
  const larger = Math.min(
    grow,
    room.side / (2 * Math.max(extent.halfWidth, 1)),
    (room.down - 2 * drop) / tall,
  );
  const reach = room.side - extent.halfWidth * larger;
  // A slide of `slant` units to the side for each unit of height needs a shape that is this much larger.
  const slant = (1 + larger) ** 2 - 1;
  const later = reach > 0 ? slant / (reach * turn) : 0;
  return {
    x:
      extent.middle.x +
      (shape.x - extent.middle.x) * (1 + larger) +
      reach * Math.sin(turn * (seconds - (shape.y - extent.lowest) * later)),
    y: extent.highest + (shape.y - extent.highest) * (1 + larger) + bow,
  };
}
