import {
  MOUSETRAPS,
  type Toward,
  type TrapCell,
  type TrapKind,
  type TrapPicture,
  type TrapStart,
} from "../content/mousetraps.ts";
import type { Trap } from "./cellar-hazards-state.ts";
import type { Point } from "./enemy-helpers.ts";

// Where the mousetraps throw their baits, and which traps a chain reaches. The sim uses the directions, and the bot and the
// tests look ahead with `predictChain()`: each picture must have a trap that sets off all others.

/** The middle of a place of the table. */
export function cellPlace({ column, row }: TrapCell): Point {
  const { wide, high, top, columns } = MOUSETRAPS.grid;
  return { x: (column - (columns - 1) / 2) * wide, y: top - row * high };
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

/** The directions in which a trap of this kind throws. */
export function throwsOf(kind: TrapKind, toward: Toward): Toward[] {
  switch (kind) {
    case "single":
    case "lid":
      return [toward];
    case "twin":
      return [turned(toward, -1), turned(toward, 1)];
    case "rat":
      return [turned(toward, -2), toward, turned(toward, 2)];
    case "giant":
      return [...CLOCK];
  }
}

/** The direction of a trap after so many seconds on the floor: a lid turns. */
export function towardAfter({ kind, toward }: Pick<TrapStart, "kind" | "toward">, seconds: number) {
  return kind === "lid"
    ? turned(toward, 2 * Math.floor(Math.max(seconds, 0) / MOUSETRAPS.lidSeconds))
    : toward;
}

/** One trap of a chain: its number in the picture, and when it snaps. */
export type ChainLink = { trap: number; at: number };

type Flight = { from: Point; way: Point; at: number };

/** The first thing on the floor that a flight meets: a trap that did not snap yet, a jar, or nothing. */
function nextOn(
  { traps, jars }: Pick<TrapPicture, "traps" | "jars">,
  { from, way }: Flight,
  snapped: ReadonlySet<number>,
): { trap: number | null; far: number } | null {
  const { radius, jarRadius, thing } = MOUSETRAPS;
  /** The way of the flight until it touches a circle, or null. */
  const reach = (place: Point, size: number) => {
    const along = (place.x - from.x) * way.x + (place.y - from.y) * way.y;
    const beside = Math.abs((place.x - from.x) * way.y - (place.y - from.y) * way.x);
    const all = size + thing.radius;
    if (along < 1 || beside >= all) return null;
    return along - Math.sqrt(all * all - beside * beside);
  };
  const meets = [
    ...traps.flatMap((trap, index) => {
      const far = snapped.has(index) ? null : reach(cellPlace(trap), radius[trap.kind]);
      return far === null ? [] : [{ trap: index, far }];
    }),
    ...jars.flatMap((jar) => {
      const far = reach(cellPlace(jar), jarRadius);
      return far === null ? [] : [{ trap: null, far }];
    }),
  ];
  return meets.toSorted((one, other) => one.far - other.far)[0] ?? null;
}

/**
 * The chain that a shot at the trap `start` sets off, `seconds` after the traps landed: its traps in the order of their
 * times.
 */
export function predictChain(
  picture: Pick<TrapPicture, "traps" | "jars">,
  start: number,
  seconds = 0,
): ChainLink[] {
  const { thing, snapSeconds } = MOUSETRAPS;
  const snapped = new Set([start]);
  const chain: ChainLink[] = [];
  let flights: Flight[] = [];
  const snaps: ChainLink[] = [{ trap: start, at: 0 }];
  for (;;) {
    // What happens next: a trap snaps and throws, or a flight meets something.
    const meets = flights
      .flatMap((flight) => {
        const next = nextOn(picture, flight, snapped);
        return next === null ? [] : [{ flight, ...next, at: flight.at + next.far / thing.speed }];
      })
      .toSorted((one, other) => one.at - other.at)[0];
    const snap = snaps.toSorted((one, other) => one.at - other.at)[0];
    if (snap !== undefined && (meets === undefined || snap.at <= meets.at)) {
      snaps.splice(snaps.indexOf(snap), 1);
      chain.push(snap);
      const trap = picture.traps[snap.trap];
      if (trap === undefined) continue;
      const toward = towardAfter(trap, seconds + snap.at);
      for (const one of throwsOf(trap.kind, toward))
        flights.push({ from: cellPlace(trap), way: wayOf(one), at: snap.at + snapSeconds });
      continue;
    }
    if (meets === undefined) return chain;
    flights = flights.filter((flight) => flight !== meets.flight);
    if (meets.trap === null) continue;
    snapped.add(meets.trap);
    snaps.push({ trap: meets.trap, at: meets.at });
  }
}

/** The traps that a stone from the bottom of the field reaches: nothing is under them. */
export function openTraps({ traps, jars }: Pick<TrapPicture, "traps" | "jars">): number[] {
  return traps.flatMap(({ column, row }, index) =>
    [...traps, ...jars].some((other) => other.column === column && other.row > row) ? [] : [index],
  );
}

/** True while a trap has open jaws on the floor: something can set it off. */
export function isOpen({ phase }: Pick<Trap, "phase">): boolean {
  return phase === "lying" || phase === "rattling" || phase === "hopping";
}
