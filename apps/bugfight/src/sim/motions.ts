import { isOneOf } from "@pocket-apps/core/one-of";
import {
  BLOCK_KINDS,
  BODY_GAP,
  ENTERING_MOTIONS,
  ROW_FORMATIONS,
  TURNING_FORMATIONS,
  type AntGroup,
  type BlockFormation,
  type BlockKind,
  type BlockMotion,
} from "../content/enemies.ts";
import { groupOf } from "../content/waves.ts";
import {
  DART,
  dartOffset,
  MARCH,
  marchOffset,
  marchRate,
  SCATTER,
  scatterAt,
  swapAt,
} from "./block-steps.ts";
import { clamp, smooth } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { depthOf, FIELD, FRONT_FIELD, SIDE_FIELD, TICK_SECONDS, type Field } from "./field.ts";
import { inCurrent, inRingwave, inTide, type Room } from "./pond-motions.ts";
import type { GameState } from "./state.ts";

/**
 * The motions of a block at its places. A motion moves the shape of the formation as a whole. It is a pure function of
 * the shape, the extent of the shape and the time since the start of the wave. All lengths are in field units, all
 * times in seconds. (The user's wish, 2026-12-10: the waves moved nearly always in the same way. In Chicken Invaders,
 * they circle, come from the side, shoot and go away again.)
 */

/**
 * The extent of the shape of a block. A motion uses it to keep each body in the field.
 * - `middle`: the middle of its places.
 * - `halfWidth`: how far its places go from the middle to the sides.
 * - `highest`, `lowest`: the heights of its highest and of its lowest place.
 * - `margin`: the distance from the middle of a member to the edge of its body, with a little room.
 */
export type Extent = {
  middle: Point;
  halfWidth: number;
  highest: number;
  lowest: number;
  margin: number;
  /** The field of the block. */
  field: Field;
};

/** A body keeps at least this much room to the side edges and to the top edge of the field. */
const EDGE = 12;

/** A block stays over this height: under it is the part of the field where Seven flies. */
export const LOWEST_BODY = -FIELD.height / 2 + 160;
/** The same in a level from the side: Seven has a deeper part of the field there. */
const LOWEST_BODY_SIDE = SIDE_FIELD.bottom + 420;

/** "orbit": the whole block flies in a circle, again and again. Each member circles in step with the others. */
const ORBIT = { seconds: 7, high: 60 };
/** "figure8": the whole block flies a figure eight. */
const FIGURE8 = { seconds: 10, high: 55 };
/**
 * "pendulum": the block swings as on a long rope from a point high over the field. It tilts with the swing. It is
 * lowest in the middle of the swing.
 */
const PENDULUM = { seconds: 5.5, length: 1100, mostSwing: 330, tilt: 0.5 };
/** "dive": the block sways. Each `everySeconds`, the whole block dives down toward Seven and climbs back. */
const DIVE = { everySeconds: 7, seconds: 2.6, depth: 150 };
/**
 * "split": the two halves of the block move apart to the side edges and come back. While they are apart, the left
 * half bobs up when the right half bobs down.
 * - `soft`: the width of the middle. In it, a member is part of both halves. Thus a member that turns through the
 *   middle (in a ring) does not jump.
 * - A formation that turns does not bob. Else a member that turns through the middle comes too close to its neighbors.
 */
const SPLIT = { seconds: 9, apart: 230, bob: 70, bobSeconds: 3, soft: 60 };

/**
 * "flyby": the block flies through the field from one side edge to the other.
 * - It comes in from a side edge in `inSeconds`.
 * - It holds over the field for `holdSeconds` and drifts on by `drift`. Its members spit `volley` times as often as
 *   usual: a short volley.
 * - It flies out at the other side in `outSeconds` and stays away for `awaySeconds`.
 * - Then it comes back from that side, at the next height of `heights`.
 * - Out of the field, it waits at `out` from the middle. This is farther than the half of the widest block
 *   (`BLOCK_WIDTH` in `content/rounds.ts`). Thus all blocks of a mixed wave fly in step.
 */
export const FLYBY = {
  inSeconds: 1.8,
  holdSeconds: 3.6,
  outSeconds: 1.8,
  awaySeconds: 2.2,
  drift: 80,
  heights: [0, -100, -45],
  volley: 3,
  out: FIELD.width / 2 + 660,
};

/**
 * "ripple": the block sways, and a wave runs through it from column to column: each column rises and sinks a little
 * after its neighbor (`high`, in `seconds`). `step` is the angle between two columns: two neighbors are never more
 * than `high * sin(step / 2)` apart in height. A formation that turns bobs as a whole: its columns say nothing about
 * its places.
 */
const RIPPLE = { seconds: 2.4, high: 44, step: 0.6 };
/**
 * "lanes": the rows slide through the field, as cars in their lanes. Each row is a loop: a member that leaves the field
 * at one side comes back in at the other side. In the formations of `ROW_FORMATIONS`, the rows go in turns to the left
 * and to the right; the rows of the other formations go together. The loop is the width of the field, the width of the
 * block and `pad` at each side: at the start, all members wait out of the field.
 */
const LANES = { speed: 210, pad: 60 };
/**
 * "bounce": the block flies at a slant and bounces back from the side edges, and up and down by `depth`, as a ball in
 * a box. The time of a way down and up is the same for all blocks: the bands of a mixed wave bounce in step.
 */
const BOUNCE = { speedX: 170, downSeconds: 2.6, depth: 140 };
/**
 * "sweep": the block flies from one side edge to the other in `crossSeconds` and turns there. At each turn it comes
 * `step` lower, `steps` times, then it climbs back by the same steps. It takes `stepSeconds` for a step.
 */
const SWEEP = { crossSeconds: 3.6, step: 45, steps: 3, stepSeconds: 0.5 };
/**
 * "breathe": the block sways and gets larger by `grow` and smaller again, in `seconds`. It grows from its top row down:
 * the top row stays under the top edge, and its lowest row comes at most `deepest` lower, and not under `LOWEST_BODY`.
 * A block that is nearly as wide as the field grows less.
 * A larger block only has more room between its members.
 */
const BREATHE = { seconds: 5, grow: 0.35, deepest: 140 };

/** The motions in which the block comes into the field by its motion, not on a way in (`entry`). */
export function ownsEntry(motion: BlockMotion): boolean {
  return isOneOf(ENTERING_MOTIONS, motion);
}

/** True if a member is in the field: only a member in the field attacks, and the bot looks only at these. */
export function inView(point: Point, field: Field = FRONT_FIELD): boolean {
  return (
    Math.abs(point.x) < field.right - 10 && point.y < field.top - 10 && point.y > field.bottom + 10
  );
}

/** A member of a block: its place and its state. */
type Member = Point & { state: string };

/**
 * A member of the lanes starts an attack only this far inside the side edges. Else it can follow its moving place out
 * of the field and attack from there: a carpenter ant holds its rage for 0.45 seconds, and the rows of the lanes move
 * 95 units in that time (the review, 2026-12-11). The flyby keeps its attacks: with the inset, only the members over
 * Seven attacked, and the bot lost 2 to 6 spots in the flyby of the brood chambers, not 0 to 2.
 */
const ATTACK_INSET = 150;

/**
 * True if a member of a block can start an attack now: the game goes on, and the member is at its place in the field.
 * A row of the lanes attacks only well inside the field (`ATTACK_INSET`). All kinds of blocks use this check.
 */
export function mayAttack(state: GameState, member: Member & { kind: BlockKind }): boolean {
  if (state.over !== null || member.state !== "formation" || !inView(member, state.field))
    return false;
  const block = groupOf(state.wave, member.kind);
  return block?.motion !== "lanes" || Math.abs(member.x) < state.field.right - ATTACK_INSET;
}

/**
 * True if a member of a block waits at its place out of the field (a block that flies by, or a row of the lanes). The
 * bot ignores it.
 */
export function awayInBlock(member: Member, field?: Field): boolean {
  return member.state !== "entering" && !inView(member, field);
}

/** The members of a block spit this many times as often as usual: a block that flies by spits a short volley. */
export function volleyOf(block: AntGroup): number {
  return block.motion === "flyby" ? FLYBY.volley : 1;
}

/** How far the block can move to each side: each body stays in the field. `halfWidth`: a block that is larger now. */
function sideRoom(extent: Extent, halfWidth = extent.halfWidth): number {
  // A shape that is not in the middle (a formation that is not full) has less room at one side.
  const off = Math.abs(extent.middle.x);
  return Math.max(extent.field.right - EDGE - extent.margin - halfWidth - (off < 1 ? 0 : off), 0);
}

/**
 * How far the block can move down: its lowest body stays over `LOWEST_BODY`. All motions that go down use it: with many
 * members (the free play with many enemies), a block is lower (the review of 2026-12-11).
 */
function downRoom(extent: Extent): number {
  const radius = extent.margin - BODY_GAP / 2;
  const lowest = extent.field.view === "side" ? LOWEST_BODY_SIDE : LOWEST_BODY;
  return Math.max(extent.lowest - radius - lowest, 0);
}

/** How far the block can move up: its highest body stays under the top edge. */
function upRoom(extent: Extent): number {
  return Math.max(FIELD.height / 2 - EDGE - extent.margin - extent.highest, 0);
}

/** The room of a block to each side and down. */
function roomAround(extent: Extent): Room {
  return { side: sideRoom(extent), down: downRoom(extent) };
}

/** A number from -1 to 1 that goes up and down along straight lines: 1 at 0, -1 at 0.5, 1 again at 1. */
function zigzag(part: number): number {
  return 4 * Math.abs(part - Math.floor(part) - 0.5) - 1;
}

/** The scale of the block in the motion "breathe" at its largest: the lowest row comes at most `deepest` lower. */
function largestScale(extent: Extent): number {
  const high = extent.highest - extent.lowest;
  const deepest = Math.min(downRoom(extent), BREATHE.deepest);
  // It also stays in the field at the sides.
  const widest = sideRoom(extent, 0) / Math.max(extent.halfWidth, 1);
  return clamp(
    Math.min(1 + BREATHE.grow, high > 0 ? 1 + deepest / high : 1 + BREATHE.grow, widest),
    1,
    1 + BREATHE.grow,
  );
}

/** The offset of the motion "sweep" at a time: from side to side, lower at each turn, by `step` at most. */
function sweepOffset(seconds: number, reach: number, most: number): Point {
  const { crossSeconds, steps, stepSeconds } = SWEEP;
  const step = Math.min(SWEEP.step, most / steps);
  // It starts in the middle and flies to the right first.
  const at = seconds + crossSeconds / 2;
  const turns = Math.floor(at / crossSeconds);
  const way = turns % 2 === 0 ? 1 : -1;
  const across = (at - turns * crossSeconds) / crossSeconds;
  // Down by `steps` steps, up by `steps` steps, and again.
  const depthAt = (turn: number) => {
    const level = turn % (2 * steps);
    return level <= steps ? level : 2 * steps - level;
  };
  const before = depthAt(Math.max(turns - 1, 0));
  const now = depthAt(turns);
  const depth = before + (now - before) * smooth((at - turns * crossSeconds) / stepSeconds);
  return { x: way * reach * (2 * across - 1), y: -step * depth };
}

/** The point, turned around a middle by `angle` (counterclockwise). */
export function turnedPoint(point: Point, middle: Point, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = point.x - middle.x;
  const dy = point.y - middle.y;
  return { x: middle.x + dx * cos - dy * sin, y: middle.y + dx * sin + dy * cos };
}

/** The part of the cycle of the split at a time: 0 while the halves are together, 1 while they are apart. */
function splitOpen(seconds: number): number {
  const at = seconds % SPLIT.seconds;
  // Together for 2 s, apart in 1.5 s, apart for 3.5 s, together in 1.5 s, together for 0.5 s.
  if (at < 2) return 0;
  if (at < 3.5) return smooth((at - 2) / 1.5);
  if (at < 7) return 1;
  return 1 - smooth((at - 7) / 1.5);
}

/**
 * The offset of the flyby at a time: from out of the field at one side, over the field, out at the other side. While it
 * holds, it drifts by `drift`.
 */
function flybyOffset(seconds: number, drift: number, field: Field): Point {
  const { inSeconds, holdSeconds, outSeconds, awaySeconds, heights } = FLYBY;
  // In a level from the side, no block is wider than the narrow field: it waits nearer.
  const out = field.view === "side" ? field.width : FLYBY.out;
  const cycle = inSeconds + holdSeconds + outSeconds + awaySeconds;
  const pass = Math.floor(seconds / cycle);
  const at = seconds - pass * cycle;
  // The first pass goes to the right, the next one back to the left.
  const way = pass % 2 === 0 ? 1 : -1;
  const y = heights[pass % heights.length] ?? 0;
  if (at < inSeconds) {
    const rest = 1 - at / inSeconds;
    return { x: -way * (drift + (out - drift) * rest * rest), y };
  }
  if (at < inSeconds + holdSeconds) {
    return { x: way * drift * (2 * ((at - inSeconds) / holdSeconds) - 1), y };
  }
  if (at < inSeconds + holdSeconds + outSeconds) {
    const done = (at - inSeconds - holdSeconds) / outSeconds;
    return { x: way * (drift + (out - drift) * done * done), y };
  }
  return { x: way * out, y };
}

/**
 * The place of a member of a block, moved by the motion of the block. `shape` is its place in the shape of the
 * formation, `slot` its column and its row in the block, `tick` the ticks since the start of the wave. `shapeAt` gives
 * the place of another member in the shape: in "swap", a member flies there.
 * - "sway": to the left and to the right (`swayDistance`, `swaySeconds`).
 * - "orbit": the whole block flies in a circle: each member circles in step with the others.
 * - "figure8": the whole block flies a figure eight.
 * - "pendulum": the block swings on a long rope and tilts with the swing (`PENDULUM`).
 * - "dive": it sways, and from time to time the whole block dives down toward Seven and climbs back (`DIVE`).
 * - "split": the two halves move apart and come back; apart, one half bobs up while the other one bobs down.
 * - "flyby": it flies through the field from one side edge to the other, holds for a short volley, and goes away
 *   (`FLYBY`).
 * - "ripple": it sways, and a wave runs through its columns (`RIPPLE`).
 * - "lanes": its rows slide through the field and come back in at the other side (`LANES`).
 * - "bounce": it flies at a slant and bounces back from the edges (`BOUNCE`).
 * - "sweep": from side edge to side edge, a step lower at each turn, then back up (`SWEEP`).
 * - "breathe": it sways and gets larger and smaller again (`BREATHE`).
 * - "dart": it stands still, then darts to its next place (`DART` in `block-steps.ts`).
 * - "swap": its two halves change places through each other (`SWAP`). A block whose rows have no room to open, and a
 *   formation that is not in straight rows, changes its side as a whole.
 * - "march": it hops from edge to edge, a step down at each edge (`MARCH`).
 * - "scatter": it bursts apart into a cloud and comes together again in mirrored places (`SCATTER`).
 * - "ringwave": rings run through it from its middle, as on water (`RINGWAVE` in `pond-motions.ts`).
 * - "tide": it flows to one side, piles up there and flows back (`TIDE`).
 * - "current": it streams along a lying S, and its rows follow one after the other (`CURRENT`).
 * No motion moves a block higher than its shape: the top row stays under the top edge.
 */
export function placeInMotion(
  block: AntGroup,
  extent: Extent,
  shape: Point,
  slot: { column: number; row: number },
  tick: number,
  shapeAt: (slot: { column: number; row: number }) => Point,
): Point {
  const seconds = tick * TICK_SECONDS;
  const reach = Math.min(block.swayDistance, sideRoom(extent));
  // The angle of a cycle of `period` seconds. Keep this sum: another order of the steps changes the replays a little.
  const cycleAngle = (period: number) => (2 * Math.PI * tick * TICK_SECONDS) / period;
  const sway = Math.sin(cycleAngle(block.swaySeconds)) * reach;
  const turning = isOneOf(TURNING_FORMATIONS, block.formation);
  switch (block.motion) {
    case "sway":
      return { x: shape.x + sway, y: shape.y };
    case "orbit":
      return {
        x: shape.x + Math.sin(cycleAngle(ORBIT.seconds)) * reach,
        y:
          shape.y +
          (Math.cos(cycleAngle(ORBIT.seconds)) - 1) *
            Math.min(depthOf(extent.field, ORBIT.high), downRoom(extent) / 2),
      };
    case "figure8":
      return {
        x: shape.x + Math.sin(cycleAngle(FIGURE8.seconds)) * reach,
        y:
          shape.y +
          (Math.sin(2 * cycleAngle(FIGURE8.seconds)) - 1) *
            Math.min(depthOf(extent.field, FIGURE8.high), downRoom(extent) / 2),
      };
    case "pendulum": {
      const swing = Math.min(PENDULUM.mostSwing, sideRoom(extent));
      const most = Math.asin(swing / PENDULUM.length);
      const angle = most * Math.sin(cycleAngle(PENDULUM.seconds));
      // The tilt lifts one end of the block: that end stays under the top edge.
      const mostTilt = Math.min(
        most * PENDULUM.tilt,
        upRoom(extent) / Math.max(extent.halfWidth, 1),
      );
      const tilted = turnedPoint(shape, extent.middle, most > 0 ? (angle / most) * mostTilt : 0);
      // Lowest in the middle of the swing, at the height of its shape at the ends.
      return {
        x: tilted.x + PENDULUM.length * Math.sin(angle),
        y: tilted.y + PENDULUM.length * (Math.cos(most) - Math.cos(angle)),
      };
    }
    case "dive": {
      const into = (seconds % DIVE.everySeconds) - (DIVE.everySeconds - DIVE.seconds);
      const depth = Math.min(depthOf(extent.field, DIVE.depth), downRoom(extent));
      const dip = into > 0 ? Math.sin((Math.PI * into) / DIVE.seconds) ** 2 * depth : 0;
      return { x: shape.x + sway, y: shape.y - dip };
    }
    case "split": {
      const open = splitOpen(seconds);
      const apart = Math.min(SPLIT.apart, sideRoom(extent)) * open;
      // One half bobs up, the other one down: the lower half stays over the part of Seven (with many members, a block
      // is lower). The bands of a mixed wave bob in step: they have room under them.
      const most = Math.min(SPLIT.bob, downRoom(extent), splitUp(block, extent));
      const bob = turning ? 0 : most * open * Math.sin(cycleAngle(SPLIT.bobSeconds));
      const fromMiddle = shape.x - extent.middle.x;
      const half = clamp(fromMiddle / SPLIT.soft, -1, 1);
      // A member of a formation that does not turn keeps its side: its whole half bobs by the same height. A member in
      // the middle of an odd block does not bob.
      const side = Math.abs(fromMiddle) < 1 ? 0 : Math.sign(fromMiddle);
      return { x: shape.x + apart * half, y: shape.y - bob * side };
    }
    case "flyby": {
      // A low pass stays over the part of Seven, and the drift keeps the block in the field (with many members, a
      // block is lower and wider).
      const offset = flybyOffset(seconds, Math.min(FLYBY.drift, sideRoom(extent)), extent.field);
      return { x: shape.x + offset.x, y: shape.y + Math.max(offset.y, -downRoom(extent)) };
    }
    case "ripple": {
      // The chevrons and the hourglass have no columns: the wave runs from side to side, lower and longer.
      const free = isOneOf(FREE_FORMATIONS, block.formation);
      const along = free ? (shape.x / (2 * extent.margin)) * 0.4 : slot.column * RIPPLE.step;
      const phase = cycleAngle(RIPPLE.seconds) - (turning ? 0 : along);
      const high = Math.min(free ? RIPPLE.high * 0.6 : RIPPLE.high, downRoom(extent));
      return { x: shape.x + sway, y: shape.y - high * (0.5 - 0.5 * Math.cos(phase)) };
    }
    case "lanes": {
      const loop = extent.field.width + 2 * (extent.halfWidth + extent.margin + LANES.pad);
      const way = isOneOf(ROW_FORMATIONS, block.formation) && slot.row % 2 === 1 ? -1 : 1;
      const moved = shape.x - extent.middle.x + way * (loop / 2 + LANES.speed * seconds);
      return { x: moved - loop * Math.floor(moved / loop + 0.5), y: shape.y };
    }
    case "bounce": {
      const free = sideRoom(extent);
      const across = free > 0 ? zigzag(0.25 + (BOUNCE.speedX * seconds) / (4 * free)) : 0;
      const down = 0.5 - 0.5 * zigzag(seconds / (2 * BOUNCE.downSeconds));
      const depth = Math.min(depthOf(extent.field, BOUNCE.depth), downRoom(extent));
      return { x: shape.x + free * across, y: shape.y - depth * down };
    }
    case "sweep": {
      const offset = sweepOffset(seconds, sideRoom(extent), downRoom(extent));
      return { x: shape.x + offset.x, y: shape.y + offset.y };
    }
    case "breathe": {
      const largest = largestScale(extent);
      const scale = 1 + (largest - 1) * (0.5 - 0.5 * Math.cos(cycleAngle(BREATHE.seconds)));
      const free = sideRoom(extent, extent.halfWidth * largest);
      return {
        x:
          extent.middle.x +
          (shape.x - extent.middle.x) * scale +
          Math.sin(cycleAngle(block.swaySeconds)) * Math.min(block.swayDistance, free),
        y: extent.highest + (shape.y - extent.highest) * scale,
      };
    }
    case "dart": {
      const offset = dartOffset(
        seconds,
        sideRoom(extent),
        Math.min(depthOf(extent.field, DART.depth), downRoom(extent)),
      );
      return { x: shape.x + offset.x, y: shape.y + offset.y };
    }
    case "march": {
      // The rows hop one after the other, from the bottom row up.
      const rows = isOneOf(ROW_FORMATIONS, block.formation) ? block.rows - 1 - slot.row : 0;
      const later = Math.min(rows * ROW_LAG, 1 - MARCH.move);
      const offset = marchOffset(seconds, sideRoom(extent), downRoom(extent), later);
      return { x: shape.x + offset.x, y: shape.y + offset.y };
    }
    case "ringwave":
      return inRingwave(shape, extent, roomAround(extent), seconds);
    case "tide":
      return inTide(shape, extent, roomAround(extent), seconds);
    case "current": {
      const inRows = isOneOf(ROW_FORMATIONS, block.formation);
      const rowsUnder = inRows ? block.rows - 1 - slot.row : null;
      return inCurrent(shape, extent, roomAround(extent), rowsUnder, seconds);
    }
    case "swap":
      return inSwap(block, extent, shape, slot, seconds, shapeAt, sway);
    case "scatter": {
      const { apart, mirrored } = scatterAt(seconds, chanceOf(slot));
      const home = {
        x: (mirrored ? 2 * extent.middle.x - shape.x : shape.x) + sway,
        y: shape.y,
      };
      if (apart <= 0) return home;
      const cloud = cloudPlace(block, extent, slot, seconds);
      return {
        x: home.x + (cloud.x - home.x) * apart,
        y: home.y + (cloud.y - home.y) * apart,
      };
    }
  }
}

/**
 * How far the upper half of a split can bob up: the high formations of `FREE_FORMATIONS` stay under the top edge. The
 * other ones have room there, and the bands of a mixed wave must bob by the same height.
 */
function splitUp(block: AntGroup, extent: Extent): number {
  return isOneOf(FREE_FORMATIONS, block.formation) ? upRoom(extent) : SPLIT.bob;
}

/** The formations that stand still, but have no columns and no straight rows: `column` says nothing about a place. */
const FREE_FORMATIONS = ["chevrons", "hourglass"] as const satisfies BlockFormation[];

/** In the march, a row hops this part of a hop later than the row under it. */
const ROW_LAG = 0.09;

/** A fixed number from 0 to 1 for a place in a block: it looks like chance. */
function chanceOf({ column, row }: { column: number; row: number }, salt = 0): number {
  const mixed = Math.sin(column * 12.9898 + row * 78.233 + salt * 37.719) * 43758.5453;
  return mixed - Math.floor(mixed);
}

/**
 * The place of a member in the motion "swap". The rows open to two rooms, and one half sinks by one room: then each row
 * of it flies through the gap between two rows of the other half, and all keep their room. The top row stays at its
 * height. Each half keeps its order: a member flies to the place of the member as many columns farther as the other
 * half has.
 */
function inSwap(
  block: AntGroup,
  extent: Extent,
  shape: Point,
  slot: { column: number; row: number },
  seconds: number,
  shapeAt: (slot: { column: number; row: number }) => Point,
  sway: number,
): Point {
  const { open, over, sinks } = swapAt(seconds);
  const room = 2 * extent.margin;
  const high = block.rows > 1 ? (extent.highest - extent.lowest) / (block.rows - 1) : 2 * room;
  const opened = Math.max(2 * room - high, 0);
  const inRows = isOneOf(ROW_FORMATIONS, block.formation);
  if (!inRows || block.columns < 2 || opened * (block.rows - 1) + room > downRoom(extent)) {
    // The whole block changes its side on a bow: lowest in the middle of its way.
    const dip = Math.min(SIDE_DIP, downRoom(extent)) * Math.sin(Math.PI * over);
    return { x: shape.x + sideRoom(extent) * (2 * smooth(over) - 1), y: shape.y - dip };
  }
  const left = Math.floor(block.columns / 2);
  const isLeft = slot.column < left;
  const other = shapeAt({
    row: slot.row,
    column: slot.column + (isLeft ? block.columns - left : -left),
  });
  const down = open * (opened * slot.row + (isLeft === sinks < 0 ? room : 0));
  return { x: shape.x + (other.x - shape.x) * over + sway, y: shape.y - down };
}

/** The depth of the bow of a block that changes its side as a whole. */
const SIDE_DIP = 110;

/**
 * The place of a member in the cloud of the motion "scatter": the members in their order, each one anywhere in its own
 * cell of a grid over the upper field. The cells have room for a body and more, so that two members keep their room.
 * Each member floats a little in its cell, and each cloud is another one (`seconds` chooses it).
 */
function cloudPlace(
  block: AntGroup,
  extent: Extent,
  slot: { column: number; row: number },
  seconds: number,
): Point {
  const room = 2 * extent.margin;
  const count = block.columns * block.rows;
  const wide = extent.field.width - 2 * EDGE - room;
  // A shape that turns counts as a little higher than it is: the cloud stays under the top edge.
  const top = Math.min(extent.highest, FIELD.height / 2 - EDGE - extent.margin);
  const high = top - extent.lowest + downRoom(extent);
  // As many rows as fit, but a row with at least 5 members.
  const most = Math.max(Math.floor(high / (room * SCATTER.cell)) + 1, 1);
  const rows = clamp(Math.ceil(count / 5), 1, most);
  const number = slot.row * block.columns + slot.column;
  const row = Math.floor((number * rows) / count);
  const first = Math.ceil((row * count) / rows);
  const inRow = Math.ceil(((row + 1) * count) / rows) - first;
  const cellX = wide / inRow;
  const cellY = rows > 1 ? high / (rows - 1) : 0;
  const { turn } = scatterAt(seconds, 0);
  const angle = 2 * Math.PI * (chanceOf(slot, turn) + seconds * 0.35);
  const float = 0.25;
  // The free part of a cell: half of it to each side. The rows at the top and at the bottom stay in their cells.
  const freeX = Math.max((cellX - room) / 2, 0);
  const freeY = Math.max((cellY - room) / 2, 0);
  const part = (salt: number) => (2 * chanceOf(slot, turn * 3 + salt) - 1) * (1 - float);
  const up = clamp(part(1) * freeY + Math.sin(angle) * float * freeY, -freeY, freeY);
  const y = top - row * cellY + up;
  return {
    x:
      (number - first + 0.5) * cellX - wide / 2 + part(2) * freeX + Math.cos(angle) * float * freeX,
    y: clamp(y, top - high, top),
  };
}

/** True while the members of a block cross each other in their flight (the motion "scatter"). */
export function isCrossing(motion: BlockMotion, tick: number): boolean {
  return motion === "scatter" && scatterAt(tick * TICK_SECONDS, 0).flying;
}

/**
 * The clock of the motion "march" runs one tick: faster with fewer members. All marching blocks of a wave have one
 * clock: they march in step.
 */
export function tickMarch(state: GameState): void {
  let living = 0;
  let all = 0;
  for (const kind of BLOCK_KINDS) {
    const block = groupOf(state.wave, kind);
    if (block?.motion !== "march") continue;
    all += block.columns * block.rows;
    for (const enemy of state.enemies) if (enemy.kind === kind) living += 1;
  }
  if (all > 0) state.round.marchTicks += marchRate(living, all);
}
