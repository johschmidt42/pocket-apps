import { MOUSETRAPS, type Toward, type TrapCell, type TrapKind } from "../content/mousetraps.ts";
import type { Trap } from "./cellar-hazards-state.ts";
import type { Point } from "./enemy-helpers.ts";

// Where the mousetraps stand, and where they throw their baits.

/** The middle of a place of a table that falls on the floor. */
export function cellPlace({ column, row }: TrapCell): Point {
  const { high, top } = MOUSETRAPS.grid;
  return { x: columnPlace(column), y: top - row * high };
}

/** The middle of a column. */
export function columnPlace(column: number): number {
  const { wide, columns } = MOUSETRAPS.grid;
  return (column - (columns - 1) / 2) * wide;
}

/** The eight directions in the order of the clock, from the top. */
const CLOCK: readonly Toward[] = [8, 9, 6, 3, 2, 1, 4, 7];

/** A direction, turned by so many eighths of a circle to the right. */
export function turned(toward: Toward, eighths: number): Toward {
  const place = (((CLOCK.indexOf(toward) + eighths) % 8) + 8) % 8;
  return CLOCK[place] ?? toward;
}

/** The step from one place of the table to the next one in a direction, as a vector of the length 1. */
export function wayOf(toward: Toward): Point {
  const { wide, high } = MOUSETRAPS.grid;
  const right = toward % 3 === 0 ? 1 : toward % 3 === 1 ? -1 : 0;
  const up = toward > 6 ? 1 : toward < 4 ? -1 : 0;
  const long = Math.hypot(right * wide, up * high);
  return { x: (right * wide) / long, y: (up * high) / long };
}

/** The directions in which a trap of this kind throws as it snaps. A lid throws later, while it spins. */
export function throwsOf(kind: TrapKind, toward: Toward): Toward[] {
  switch (kind) {
    case "single":
      return [toward];
    case "lid":
      return [];
    case "twin":
      return [turned(toward, -1), turned(toward, 1)];
    case "rat":
      return [turned(toward, -2), toward, turned(toward, 2)];
    case "giant":
      return [...CLOCK];
  }
}

/** True while a trap has open jaws on the floor: something can set it off. */
export function isOpen({ phase }: Pick<Trap, "phase">): boolean {
  return phase === "lying" || phase === "clicking" || phase === "rattling" || phase === "hopping";
}

/** The vector of the length 1 from one place to another one. From the same place: up. */
export function wayFrom(from: Point, to: Point): Point {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  return far < 0.01 ? { x: 0, y: 1 } : { x: (to.x - from.x) / far, y: (to.y - from.y) / far };
}
