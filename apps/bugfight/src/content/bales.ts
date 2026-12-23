import { FIRST_ANTS } from "./waves.ts";
import type { AntGroup, EnemyKindName } from "./enemies.ts";
import { mostGuestGrains, type GuestWave } from "./guests.ts";

// The numbers of "Rolling Bales" ("Rollende Ballen"): a hazard level of chapter 7, from the side (2026-12-22). A storm rolls
// round bales of straw over the field, from the right to the left. Lines of dust show the lane of a bale before it comes.
// A stone brakes a bale a little. A stone off its middle also turns it out of its lane: then it rolls over the enemies in its
// way. Many stones burst it. See `sim/bales.ts`. All lengths are in field units, all times in seconds. The field is the
// turned one: "wide" is across the lane (up and down on the screen).

export const BALE_SIZES = ["small", "big"] as const;
export type BaleSize = (typeof BALE_SIZES)[number];

/**
 * The enemies that ride on some bales. A stone does not reach them: the bale takes it. They fly off to hunt Seven one after
 * the other, and all at once, angry, when their bale bursts. `sim/bales.ts` makes them as wasps with no nest.
 */
export const BALE_RIDERS = "wasp" satisfies EnemyKindName;

/**
 * A bale: the dust shows its lane from the second `at` on, and the bale comes `BALES.warn` later. `lane`: the middle of its
 * lane, or the place of Seven at that time.
 */
export type BaleStart = { at: number; lane: number | "seven"; size: BaleSize; riders?: number };

export type BaleGroup = { bales: readonly BaleStart[]; guests: readonly GuestWave[] };

/** What a bale of one size is like. */
export type BaleBody = {
  /** Its length across the lane, and its radius. */
  wide: number;
  radius: number;
  /** A heavy bale moves less from each stone. */
  mass: number;
  speed: number;
  hitPoints: number;
  pollen: number;
};

/** Bales at the same time: a wall. The gap in it is the way for Seven, if he does not make one. */
const wall = (at: number, lanes: readonly number[], size: BaleSize, gap = 0): BaleStart[] =>
  lanes.map((lane, index) => ({ at: at + index * gap, lane, size }));

/** A block of guests. It is small: the field is narrow. */
const block = (columns: number, rows: number): AntGroup => ({
  ...FIRST_ANTS,
  columns,
  rows,
  spacingX: 120,
  swayDistance: 130,
});

export const BALES = {
  /**
   * Five parts: one bale at a time; the first big ones, among the hover flies; walls with a gap; bales with wasps; and the
   * storm at the end.
   */
  bales: [
    { at: 0.8, lane: "seven", size: "small" },
    { at: 4, lane: 210, size: "small" },
    { at: 5.4, lane: -210, size: "small" },
    { at: 8, lane: "seven", size: "big" },
    { at: 12, lane: -260, size: "small" },
    { at: 12.8, lane: 260, size: "small" },
    { at: 15, lane: "seven", size: "big" },
    // The first wall: the gap is at the lower edge of the screen.
    ...wall(19, [-330, -90, 150], "big"),
    { at: 23, lane: "seven", size: "small" },
    { at: 25, lane: "seven", size: "big", riders: 2 },
    { at: 28, lane: -300, size: "small" },
    // A stair.
    ...wall(30.5, [-370, -225, -80, 65, 210], "small", 0.38),
    { at: 34.5, lane: "seven", size: "big", riders: 3 },
    { at: 37.5, lane: "seven", size: "small" },
    ...wall(39.5, [330, 90, -150], "big"),
    { at: 43, lane: "seven", size: "small" },
    ...wall(44.5, [370, 225, 80, -65, -210], "small", 0.38),
    // The storm: the gap changes from wall to wall.
    { at: 49, lane: "seven", size: "big", riders: 3 },
    ...wall(51.6, [-370, -225, 225, 370], "small"),
    ...wall(53.6, [-60, 90], "small"),
    ...wall(55.4, [-370, -225, -80, 225, 370], "small"),
    ...wall(58, [-330, -90, 330], "big"),
    { at: 59.4, lane: "seven", size: "small" },
    { at: 60.6, lane: "seven", size: "big" },
  ] satisfies BaleStart[],
  guests: [
    { at: 9, wave: { hoverflies: block(5, 4) }, grains: 6 },
    { at: 22, wave: { ants: block(5, 4) }, grains: 6 },
    { at: 36, wave: { mosquitoes: { squads: 2, top: 300 } }, grains: 6 },
    { at: 46, wave: { fireants: block(5, 4) }, grains: 7 },
  ] satisfies GuestWave[],
  /** The grains that a rider shares with nobody. */
  riderGrains: 1,

  sizes: {
    small: { wide: 134, radius: 54, mass: 1, speed: 390, hitPoints: 440, pollen: 1 },
    big: { wide: 226, radius: 84, mass: 2.4, speed: 310, hitPoints: 1350, pollen: 2 },
  } satisfies Record<BaleSize, BaleBody>,
  /** The dust shows the lane for this time. */
  warn: 1.35,
  /** The wind brings a bale back to its speed, and it slows down its way to the side. */
  wind: { force: 210, drag: 0.35 },
  push: {
    /** One point of damage slows a bale of the mass 1 down by this much. It never gets slower than `slowest` of its speed. */
    brake: 0.55,
    slowest: 0.4,
    /** One point of damage at the end of a bale gives it this much speed to the other side, at most `most`. */
    side: 3.1,
    most: 330,
    /** In this part around its middle, a stone only brakes it. */
    straight: 0.3,
  },
  /** At the edge of the field, a bale rolls back to the middle with this part of its speed to the side. */
  bounce: 0.75,
  /**
   * A bale that rolls to the side faster than this rolls over the enemies. The flying enemies see the other bales come and
   * let them roll by under them.
   */
  rollOver: 75,
  /** This part of a bale rolls over Seven and the enemies: its edge is soft straw. */
  harm: 0.82,
  /** A burst of a special weapon near a bale takes so many hit points. */
  burst: { reach: 170, damage: 900 },
  /** So many enemies under one bale are a strike: its words show for `strikeSeconds`. */
  strike: 4,
  strikeSeconds: 2.2,
  /** The grains at the end, when the storm is over. */
  endPollen: 6,
  endSeconds: 2.6,
  hintSeconds: 5.5,
  /** The hint of the wasps shows for this time when the first bale with wasps comes. */
  riderHint: 4,
};

/** The number of all riders in a group. */
export function riderCount({ bales }: Pick<BaleGroup, "bales">): number {
  return bales.reduce((sum, { riders = 0 }) => sum + riders, 0);
}

/** All pollen of the level: each bale, two times the share of each guest and each rider (a bale rolls over them), and the end. */
export const BALES_POLLEN =
  BALES.bales.reduce((sum, { size }) => sum + BALES.sizes[size].pollen, 0) +
  mostGuestGrains(BALES.guests) +
  riderCount(BALES) * BALES.riderGrains * 2 +
  BALES.endPollen;
