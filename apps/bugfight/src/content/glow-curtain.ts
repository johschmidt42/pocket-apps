import type { AntGroup } from "./enemies.ts";
import { mostGuestGrains, type GuestWave } from "./guests.ts";
import { FIRST_ANTS } from "./waves.ts";

// The numbers of "The Glowing Curtain" ("Der leuchtende Vorhang"): the second hazard level of chapter 8 (2026-12-23).
// Larvae of fungus gnats hang curtains of threads with drops of glue across the way. The glue hurts Seven. Each larva holds
// the threads at both of its sides: when Seven shoots it, its threads fall, and a gap opens. The threads that fall hit the
// enemies under them. Midges stick in the glue: a free one gives pollen. A firefly in the glue bursts, and all threads near
// it fall. Some curtains sway, some close their gaps again, and the big larva spins the threads again until she is gone. See
// `sim/glow-curtain.ts`. All lengths are in field units, all times in seconds.

export type CurtainStyle = "still" | "sway" | "close";

/** A curtain that comes at the second `at`: the number of its larvae, and what sticks in the threads of which larva. */
export type CurtainPlan = {
  at: number;
  style: CurtainStyle;
  spans: number;
  midges?: readonly number[];
  fireflies?: readonly number[];
  /** The big larva creeps along this one. */
  mother?: boolean;
  /** It sways to this side first. */
  side?: 1 | -1;
};

export type CurtainGroup = { curtains: readonly CurtainPlan[]; crowds: readonly GuestWave[] };

/** The curtains of the level: the ONE place to change them. Two that come close together are one curtain with two layers. */
export const GLOW_CURTAINS: readonly CurtainPlan[] = [
  { at: 1.5, style: "still", spans: 6, midges: [1, 4] },
  { at: 7.5, style: "still", spans: 7, midges: [0, 3, 6] },
  { at: 13.5, style: "sway", spans: 7, midges: [2, 4] },
  // The first firefly: its burst opens half of the curtain.
  { at: 19.5, style: "still", spans: 8, midges: [2, 4, 5], fireflies: [3] },
  { at: 25.5, style: "close", spans: 7, midges: [1, 5] },
  // Two layers: the gap of the second one is at another place.
  { at: 31.5, style: "still", spans: 7, midges: [2] },
  { at: 34.1, style: "sway", spans: 8, midges: [5] },
  { at: 39.5, style: "still", spans: 8, midges: [1, 4, 6], mother: true },
  { at: 46.5, style: "close", spans: 8, midges: [0, 3, 7], fireflies: [5] },
  { at: 52.5, style: "sway", spans: 7, midges: [2, 4], side: 1 },
  { at: 55.1, style: "sway", spans: 7, midges: [3], side: -1 },
  { at: 61, style: "close", spans: 8, midges: [2, 5], mother: true },
  // The last one: three layers, with a firefly in each of the two outer ones.
  { at: 67.5, style: "sway", spans: 8, midges: [1, 4], fireflies: [2, 6] },
  { at: 70, style: "close", spans: 8, midges: [3, 5] },
  { at: 72.6, style: "still", spans: 8, midges: [1, 5], fireflies: [3, 6] },
];

const crowd = (columns: number, rows: number, more: Partial<AntGroup>): AntGroup => ({
  ...FIRST_ANTS,
  ...{ columns, rows, spacingX: 150, spacingY: 76, swayDistance: 120 },
  ...more,
});

/** The guests between the curtains. None of them dives, and each way in stays in the upper
 * half: Seven has no room for them in a gap. */
export const CURTAIN_CROWDS: readonly GuestWave[] = [
  { at: 4, wave: { ants: crowd(7, 2, { entry: "sides" }) }, grains: 3 },
  { at: 15, wave: { hoverflies: crowd(7, 2, { entry: "snake" }) }, grains: 3 },
  { at: 23, wave: { ants: crowd(8, 3, { entry: "fountain" }) }, grains: 3 },
  { at: 35, wave: { fireants: crowd(8, 2, { entry: "rain", formation: "wedge" }) }, grains: 3 },
  { at: 43, wave: { hoverflies: crowd(8, 2, { entry: "sides" }) }, grains: 3 },
  { at: 55, wave: { ants: crowd(9, 3, { entry: "fountain" }) }, grains: 3 },
  { at: 61, wave: { fireants: crowd(8, 2, { entry: "snake" }) }, grains: 3 },
];

export const GLOW_CURTAIN = {
  /** The clock of the level runs this many times faster while no curtain and no enemy is there. */
  emptyClock: 4,
  /** The curtains and the ground come toward Seven with this speed. */
  speed: 108,
  /** The threads trail this far behind the cord. They hurt over this whole length. */
  deep: 128,
  /** All spans of a curtain together are this wide: also a curtain that sways reaches over both edges. */
  wide: 1900,
  sway: { far: 115, rate: 0.95 },

  larva: { hitPoints: 120, radius: 34, front: 20 },
  /** The threads fall for this time. After `safe`, they do not hurt Seven. They hit the enemies under them. */
  fall: { seconds: 0.55, safe: 0.08, damage: 200, more: 70 },
  /** In a curtain that closes, the threads of the neighbors creep into a gap after `wait`, up to this part of it. */
  close: { wait: 1.7, perSecond: 0.2, most: 0.5 },

  prey: { glue: 40, radius: 27, back: 66 },
  /** All threads this near to a firefly fall when it bursts. */
  burst: { reach: 330, damage: 260 },

  /** The big larva: she creeps to a gap and spins its threads again in `spin` seconds. */
  mother: { hitPoints: 540, radius: 50, speed: 150, guard: 70, spin: 1.3, part: 0.6 },

  /** A larva swells for `warn` seconds, and then it flings a drop of glue at Seven. */
  drip: { first: 1.4, every: 1.9, warn: 0.65, speed: 330, radius: 10, near: 230, far: 760 },

  /** So many midges are free: the bonus. */
  goal: 18,
  pollen: { midge: 1.5, goal: 10, mother: 4, end: 8 },
  end: { seconds: 3.6, pay: 1 },
  hintSeconds: 6.5,
  noteSeconds: 3.5,
} as const;

/** All pollen of the level: two times the share of each guest, the midges, the goal, the big larvae and the end. */
export const CURTAIN_POLLEN =
  mostGuestGrains(CURTAIN_CROWDS) +
  Math.floor(
    GLOW_CURTAINS.reduce((sum, { midges = [] }) => sum + midges.length, 0) *
      GLOW_CURTAIN.pollen.midge,
  ) +
  GLOW_CURTAIN.pollen.goal +
  GLOW_CURTAINS.filter(({ mother }) => mother === true).length * GLOW_CURTAIN.pollen.mother +
  GLOW_CURTAIN.pollen.end;
