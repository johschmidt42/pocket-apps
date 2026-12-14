import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import { clamp } from "./curves.ts";
import type { Circle, Point } from "./enemy-helpers.ts";
import type { DeathwatchBarrel } from "./state.ts";

/**
 * The barrel of the Deathwatch (`deathwatch.ts`): a wine barrel that lies on the floor. Its own places count along it (`u`,
 * from its left end to its right end) and across it (`v`). The camera sees `rows` staves, each in three pieces. A shot hits
 * the piece that is nearest to it. When the piece is gone, the shot goes through the hole.
 */

const { half, belly, end, rows, columns, stave } = BOSS.barrel;

/** A place on the barrel: along it and across it. */
export type OnBarrel = { u: number; v: number };

/** A new barrel: all its staves are whole. */
export function newBarrel(y: number): DeathwatchBarrel {
  return {
    x: BOSS.barrel.x,
    y,
    turn: -0.12,
    swayTicks: 0,
    staves: Array.from({ length: rows * columns }, () => stave),
    jolt: 0,
    bung: true,
  };
}

/** Its radius at a place along it: it is thick in its middle. */
export const radiusAt = (u: number): number =>
  end + (belly - end) * (1 - Math.min((u / half) ** 2, 1));

type Placed = Pick<DeathwatchBarrel, "x" | "y" | "turn">;

/** The place in the field of a place on the barrel. */
export function toField(barrel: Placed, { u, v }: OnBarrel): Point {
  const cos = Math.cos(barrel.turn);
  const sin = Math.sin(barrel.turn);
  return { x: barrel.x + cos * u - sin * v, y: barrel.y + sin * u + cos * v };
}

/** The place on the barrel of a place in the field. */
export function toBarrel(barrel: Placed, at: Point): OnBarrel {
  const cos = Math.cos(barrel.turn);
  const sin = Math.sin(barrel.turn);
  const dx = at.x - barrel.x;
  const dy = at.y - barrel.y;
  return { u: cos * dx + sin * dy, v: cos * dy - sin * dx };
}

/** A place where the beetle can come out, with the direction to the outside (both on the barrel). */
type Place = OnBarrel & { outU: number; outV: number };

const onSide = (u: number, side: number): Place => ({
  u,
  v: side * radiusAt(u),
  outU: 0,
  outV: side,
});

/** The places where it can come out: two on each long side, and the two lids. */
export const PLACES: readonly Place[] = [
  onSide(-125, -1),
  onSide(125, -1),
  { u: half, v: 0, outU: 1, outV: 0 },
  onSide(125, 1),
  onSide(-125, 1),
  { u: -half, v: 0, outU: -1, outV: 0 },
];

/** The bung is in the middle of one long side. The other hole of the wine is on the other side. */
export const BUNG = onSide(0, -1);
export const TAP = onSide(0, 1);

/** The direction to the outside of a place, in the field (a unit vector). */
export function outOf(barrel: Placed, { outU, outV }: Place): Point {
  const cos = Math.cos(barrel.turn);
  const sin = Math.sin(barrel.turn);
  return { x: cos * outU - sin * outV, y: sin * outU + cos * outV };
}

/** The middle of its head is this far outside of the staves when it is out, and this far inside before. */
const HEAD_OUT = 24;
const HEAD_IN = 74;

/** The place of its head at a place of the barrel. `out` is how far it is out, from 0 to 1. */
export function headAt(barrel: Placed, index: number, out: number): Point {
  const place = PLACES[index] ?? BUNG;
  const at = toField(barrel, place);
  const away = outOf(barrel, place);
  const far = -HEAD_IN + (HEAD_IN + HEAD_OUT) * out;
  return { x: at.x + away.x * far, y: at.y + away.y * far };
}

/** A head at a place that points up more than this is behind the barrel: no stone of Seven gets there. */
const BEHIND = 0.3;

/** True if Seven can hit a head at this place from below. */
export function isInReach(barrel: Placed, index: number): boolean {
  const place = PLACES[index];
  return place !== undefined && outOf(barrel, place).y < BEHIND;
}

/** The place where it can come out that is nearest to a point of the field. */
export function nearestPlace(barrel: Placed, at: Point): number {
  let best = 0;
  let least = Infinity;
  for (const [index, place] of PLACES.entries()) {
    const there = toField(barrel, place);
    const far = Math.hypot(there.x - at.x, there.y - at.y);
    if (!isInReach(barrel, index) || far >= least) continue;
    least = far;
    best = index;
  }
  return best;
}

/** The piece of a stave at a place on the barrel: its number in `staves`. */
export function pieceAt({ u, v }: OnBarrel): number {
  const column = clamp(Math.floor(((u + half) / (2 * half)) * columns), 0, columns - 1);
  const across = clamp(v / radiusAt(clamp(u, -half, half)), -1, 1);
  const row = clamp(Math.floor(((across + 1) / 2) * rows), 0, rows - 1);
  return row * columns + column;
}

/** The next whole piece behind a hole, across the barrel. Without one, the hole itself. */
export function nextPiece({ staves }: Pick<DeathwatchBarrel, "staves">, hole: number): number {
  const side = hole < (rows * columns) / 2 ? 1 : -1;
  for (let index = hole; index >= 0 && index < staves.length; index += side * columns)
    if ((staves[index] ?? 0) > 0) return index;
  return hole;
}

/** The middle of a piece of a stave on the barrel. */
export function middleOfPiece(index: number): OnBarrel {
  const u = (((index % columns) + 0.5) / columns) * 2 * half - half;
  const across = ((Math.floor(index / columns) + 0.5) / rows) * 2 - 1;
  return { u, v: across * radiusAt(u) };
}

/** The circles along it: a stone hits it there, and they hurt Seven. */
export function circlesOf(barrel: Placed): Circle[] {
  return [-165, -85, 0, 85, 165].map((u) => ({
    ...toField(barrel, { u, v: 0 }),
    radius: radiusAt(u) * 0.97,
  }));
}

/** The turn of the barrel at which the bung points to this place of the field. */
export function turnToward(barrel: Placed, at: Point): number {
  return Math.atan2(at.x - barrel.x, barrel.y - at.y);
}
