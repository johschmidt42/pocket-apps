import { FROST, type FrostSide } from "../content/frost.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { PLATES, plateAt } from "./frost-plates.ts";
import { random } from "./random.ts";
import type { Frost, GameState, IcePlate } from "./state.ts";

// The ice of "The First Frost": how it grows from plate to plate, cracks, breaks and melts.

const { grow: GROW, breath: BREATH } = FROST;

export function firstIce(): IcePlate[] {
  return PLATES.map(() => ({
    ...{ growth: 0, hitPoints: FROST.hitPoints, hitTicks: 1000, way: 0, bareTicks: 0, breath: 0 },
  }));
}

/** True if the ice on this plate is thick enough for a stone, a pest and the cold. */
export const isSolid = (plate: IcePlate | undefined): boolean =>
  plate !== undefined && plate.growth >= FROST.solid;

/** The ice at a place, or undefined where there is none. */
export function iceAt(frost: Frost, at: Point): number | undefined {
  const index = plateAt(at);
  return isSolid(frost.plates[index]) ? index : undefined;
}

/** The part of the field that has ice, from 0 to 1. */
export function iceShare(frost: Frost): number {
  return frost.plates.filter(({ growth }) => growth > 0).length / frost.plates.length;
}

/** How far the night is, from 0 to 1. */
const nightOf = (frost: Frost): number =>
  clamp(frost.clock / TICKS_PER_SECOND / FROST.sun.at, 0, 1);

/** The ice grows for one tick. */
export function growIce(frost: Frost): void {
  const night = nightOf(frost);
  const { first, last } = GROW.most;
  const full = iceShare(frost) >= first + (last - first) * night;
  const seconds = GROW.first + (GROW.last - GROW.first) * night;
  frost.plates.forEach((plate, index) => {
    const place = PLATES[index];
    if (place === undefined) return;
    plate.hitTicks += 1;
    if (plate.breath > 0) {
      // The cold breath: the ice shoots in, one plate after the other.
      plate.breath -= 1;
      if (plate.breath === 0) plate.growth = Math.max(plate.growth, 0.02);
    }
    if (plate.bareTicks > 0) {
      plate.bareTicks -= 1;
      return;
    }
    if (plate.growth >= 1) return;
    if (plate.growth === 0) {
      if (full) return;
      const from = place.neighbors.find((other) => (frost.plates[other]?.growth ?? 0) >= 1);
      if (from === undefined && !place.edge) return;
      const start = from === undefined ? undefined : PLATES[from];
      plate.way =
        start === undefined ? inward(place) : Math.atan2(place.y - start.y, place.x - start.x);
      plate.hitPoints = FROST.hitPoints;
    }
    const slow = place.y < GROW.lowFrom ? GROW.low : 1;
    plate.growth = Math.min(
      plate.growth + TICK_SECONDS / (seconds * slow * (0.7 + 0.6 * place.own)),
      1,
    );
  });
}

/** The direction from the edge into the field. */
function inward({ x, y }: Point): number {
  if (y > FIELD.height / 2 - 90) return -Math.PI / 2;
  return x < 0 ? 0 : Math.PI;
}

/** A cold breath comes from this side: its place on that side is random. */
export function breathOf(state: GameState, side: FrostSide): NonNullable<Frost["breath"]> {
  const at = side === "top" ? (random(state) - 0.5) * 900 : -260 + random(state) * 330;
  return { side, at, ticks: -ticksOf(BREATH.warn) };
}

/** The band of ice of a cold breath: each plate in it, and the part of its way (0 to 1) at which the ice gets there. */
export function bandOf({
  side,
  at,
}: {
  side: FrostSide;
  at: number;
}): { index: number; part: number }[] {
  return PLATES.flatMap(({ x, y }, index) => {
    const deep =
      side === "top"
        ? (FIELD.height / 2 - y) / FIELD.height
        : (side === "left" ? x + FIELD.width / 2 : FIELD.width / 2 - x) / FIELD.width;
    const aside = Math.abs((side === "top" ? x : y) - at);
    // The band gets narrow at its end, as a tongue.
    const part = clamp(deep / BREATH.deep, 0, 1);
    return deep < BREATH.deep && aside < BREATH.half * (1 - part * 0.55) ? [{ index, part }] : [];
  });
}

/** The breath blows: its plates get their ice one after the other. */
export function blowIce(frost: Frost, breath: NonNullable<Frost["breath"]>): void {
  const way = { left: 0, right: Math.PI, top: -Math.PI / 2 }[breath.side];
  for (const { index, part } of bandOf(breath)) {
    const plate = frost.plates[index];
    if (plate === undefined || plate.growth > 0 || plate.bareTicks > 0) continue;
    Object.assign(plate, { way, hitPoints: FROST.hitPoints });
    plate.breath = 1 + Math.round(ticksOf(BREATH.seconds) * part);
  }
}

/**
 * Breaks a plate. The break runs on into each neighbor that is cracked enough: they break in one piece. Returns the numbers
 * of all plates that broke.
 */
export function breakPlate(frost: Frost, first: number, bare: number): number[] {
  const broken: number[] = [];
  const next = [first];
  while (next.length > 0) {
    const index = next.shift();
    const plate = index === undefined ? undefined : frost.plates[index];
    if (index === undefined || plate === undefined || plate.growth === 0) continue;
    Object.assign(plate, { growth: 0, bareTicks: ticksOf(bare), breath: 0, hitTicks: 1000 });
    broken.push(index);
    for (const other of PLATES[index]?.neighbors ?? []) {
      const beside = frost.plates[other];
      if (beside === undefined || beside.growth === 0) continue;
      beside.hitPoints -= FROST.runs;
      beside.hitTicks = 0;
      if (beside.hitPoints <= 0) next.push(other);
    }
  }
  return broken;
}

/** A hit on a plate. Returns the plates that broke. */
export function crackPlate(
  frost: Frost,
  index: number,
  damage: number,
  at: Point,
  events: SimEvent[],
): number[] {
  const plate = frost.plates[index];
  if (plate === undefined) return [];
  plate.hitPoints -= damage;
  plate.hitTicks = 0;
  if (plate.hitPoints > 0) {
    events.push({ type: "frost-crack", x: at.x, y: at.y });
    return [];
  }
  const broken = breakPlate(frost, index, FROST.bare);
  events.push({ type: "frost-break", x: at.x, y: at.y, count: broken.length });
  return broken;
}

/** All ice in this circle is gone. Returns the plates that broke. */
export function meltAround(frost: Frost, at: Point, reach: number): number[] {
  const melted: number[] = [];
  frost.plates.forEach((plate, index) => {
    const place = PLATES[index];
    if (place === undefined || Math.hypot(place.x - at.x, place.y - at.y) > reach) return;
    if (plate.growth > 0) melted.push(index);
    Object.assign(plate, { growth: 0, breath: 0, bareTicks: ticksOf(FROST.warmBare) });
  });
  return melted;
}
