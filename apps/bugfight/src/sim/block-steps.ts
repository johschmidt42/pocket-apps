import { clamp, smooth, smoother } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";

/**
 * The time plans of four motions of a block (chapter 3, 2026-12-13): "dart", "march", "swap" and "scatter".
 * `motions.ts` uses them. Each function is a pure function of the time since the start of the wave, in seconds.
 * An offset from -1 to 1 is a part of the room that the block has to a side; a depth from 0 to 1 is a part of the way
 * that it can go down.
 */

/**
 * "dart": the whole block stands still in the air, as a hover fly. Then it pulls back a little (`back` field units in
 * `windSeconds`: the warning) and darts to its next place in `dartSeconds`. `places` are its places, one after the
 * other, again and again: no two in a row are the same.
 */
export const DART = {
  standSeconds: 1.15,
  windSeconds: 0.25,
  dartSeconds: 0.3,
  back: 16,
  depth: 110,
  places: [
    { x: 0, y: 0 },
    { x: -1, y: 0.35 },
    { x: -0.15, y: 1 },
    { x: 1, y: 0.2 },
    { x: 0.45, y: 0.9 },
    { x: -0.6, y: 0 },
    { x: 0.7, y: 0.55 },
  ],
} as const;

/** The offset of the motion "dart" at a time. `reach` and `depth` are its room to the sides and down. */
export function dartOffset(seconds: number, reach: number, depth: number): Point {
  const { standSeconds, windSeconds, dartSeconds, back, places } = DART;
  const cycle = standSeconds + windSeconds + dartSeconds;
  const turn = Math.floor(seconds / cycle);
  const at = seconds - turn * cycle;
  const place = (index: number): Point => {
    const { x, y } = places[index % places.length] ?? places[0];
    return { x: x * reach, y: -y * depth };
  };
  const from = place(turn);
  const to = place(turn + 1);
  if (at < standSeconds) return from;
  // It pulls back a small part of its way, and stays inside its room. Up and down, this part does not depend on the
  // room to the sides: the bands of a mixed wave are not equally wide, and they dart in step.
  const pull = (way: number) => clamp(way * 0.1, -back, back);
  const behind = {
    x: clamp(from.x - pull(to.x - from.x), -reach, reach),
    y: clamp(from.y - pull(to.y - from.y), -depth, 0),
  };
  const between = (a: Point, b: Point, part: number): Point => ({
    x: a.x + (b.x - a.x) * part,
    y: a.y + (b.y - a.y) * part,
  });
  if (at < standSeconds + windSeconds)
    return between(from, behind, smooth((at - standSeconds) / windSeconds));
  return between(behind, to, smoother((at - standSeconds - windSeconds) / dartSeconds));
}

/**
 * "march": the steps of Space Invaders. The block hops to the side, `hops` hops from edge to edge. At the edge, it hops
 * a step down and marches back. After `levels` steps down, it crosses one more time, then it climbs back up in one go,
 * a step per hop. A hop takes `hopSeconds`; the block moves in the first `move` part of it and then stands.
 * With fewer members, its clock runs faster (`marchRate()`), up to `fastest` times.
 */
export const MARCH = { hops: 8, hopSeconds: 0.5, move: 0.5, levels: 4, step: 34, fastest: 2.6 };

/** The speed of the clock of the march while `living` of `all` members live. */
export function marchRate(living: number, all: number): number {
  const gone = 1 - clamp(living / Math.max(all, 1), 0, 1);
  return 1 + (MARCH.fastest - 1) * gone;
}

/** The place of the march after `hop` whole hops: its part to the side (-1 to 1) and its steps down. */
function marchAt(hop: number): Point {
  const { hops, levels } = MARCH;
  // It starts in the middle and marches to the right.
  const all = hop + hops / 2;
  // One round: a crossing and a step down for each level, one more crossing, then the steps up.
  const round = levels * (hops + 1) + hops + levels;
  const number = Math.floor(all / round);
  const left = all - number * round;
  const crossing = Math.min(Math.floor(left / (hops + 1)), levels);
  const into = left - crossing * (hops + 1);
  // Each crossing changes the side. A round has an odd number of crossings: the next round starts at the other side.
  const way = (number * (levels + 1) + crossing) % 2 === 0 ? 1 : -1;
  const x = way * ((2 * Math.min(into, hops)) / hops - 1);
  const down =
    crossing < levels ? crossing + Math.max(into - hops, 0) : levels - Math.max(into - hops, 0);
  return { x, y: down };
}

/** The offset of the motion "march" at a time of its clock. `later`: this row hops a little later than the first one. */
export function marchOffset(seconds: number, reach: number, depth: number, later: number): Point {
  const { hopSeconds, move, levels, step } = MARCH;
  const at = seconds / hopSeconds;
  const hop = Math.floor(at);
  const from = marchAt(hop);
  const to = marchAt(hop + 1);
  const part = (lag: number) => smooth((at - hop - lag) / move);
  // Only the hops to the side come row by row. Up and down, all rows hop together: they keep their room.
  return {
    x: reach * (from.x + (to.x - from.x) * part(later)),
    y: -Math.min(step, depth / levels) * (from.y + (to.y - from.y) * part(0)),
  };
}

/**
 * "swap": the two halves of the block change places through each other. The block stands and sways for `restSeconds`.
 * Then its rows open and one half sinks into the gaps of the other (`openSeconds`), the halves fly through each other
 * (`crossSeconds`), and the rows close. The next time, they fly back, and the other half sinks.
 */
export const SWAP = { restSeconds: 2.1, openSeconds: 0.5, crossSeconds: 1.4 };

/**
 * The swap at a time: how far the rows are open (0 to 1), how far the halves are on their way to the other side (0 at
 * their own places, 1 at the places of the other half), and the half that sinks.
 */
export function swapAt(seconds: number): { open: number; over: number; sinks: -1 | 1 } {
  const { restSeconds, openSeconds, crossSeconds } = SWAP;
  const cycle = restSeconds + 2 * openSeconds + crossSeconds;
  const turn = Math.floor(seconds / cycle);
  const at = seconds - turn * cycle - restSeconds;
  const open =
    smooth(at / openSeconds) * (1 - smooth((at - openSeconds - crossSeconds) / openSeconds));
  const done = smooth((at - openSeconds) / crossSeconds);
  const back = turn % 2 === 1;
  return { open, over: back ? 1 - done : done, sinks: back ? -1 : 1 };
}

/**
 * "scatter": the members burst apart into a loose cloud over the whole upper field, hang there, and come together
 * again, each one at the mirror picture of its old place. `restSeconds`: the block at its places; `outSeconds`: the
 * burst; `cloudSeconds`: the cloud; `backSeconds`: the way back, where each member starts up to `late` (a part of the
 * way) later than the first one. On the two flights, the members cross each other, as a swarm does.
 */
export const SCATTER = {
  restSeconds: 2.6,
  outSeconds: 0.8,
  cloudSeconds: 2.2,
  backSeconds: 1.3,
  late: 0.35,
  /** The cells of the cloud are at least this wide and high, in rooms. */
  cell: 1.15,
};

/**
 * The scatter at a time: how far the block is apart (0: at its places, 1: in the cloud) and whether its places are the
 * mirror picture now. `late` (0 to 1) is the turn of a member on the way back. `flying`: on one of the two flights.
 */
export function scatterAt(
  seconds: number,
  late: number,
): { apart: number; mirrored: boolean; flying: boolean; turn: number } {
  const { restSeconds, outSeconds, cloudSeconds, backSeconds } = SCATTER;
  const cycle = restSeconds + outSeconds + cloudSeconds + backSeconds;
  const turn = Math.floor(seconds / cycle);
  const at = seconds - turn * cycle;
  const out = clamp((at - restSeconds) / outSeconds, 0, 1);
  const home = clamp((at - restSeconds - outSeconds - cloudSeconds) / backSeconds, 0, 1);
  const lag = late * SCATTER.late;
  // Fast at first, as a burst; slow at both ends on the way back.
  const apart =
    home > 0
      ? 1 - smoother((home - lag) / (1 - SCATTER.late))
      : 1 - (1 - out) * (1 - out) * (1 - out);
  return {
    apart,
    // In the cloud, the places change to their mirror picture: nobody sees it.
    mirrored: (turn + (home > 0 ? 1 : 0)) % 2 === 1,
    flying: (out > 0 && out < 1) || (home > 0 && home < 1),
    turn,
  };
}
