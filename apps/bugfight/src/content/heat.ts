import type { AntGroup, EnemyKindName } from "./enemies.ts";
import { mostGuestGrains, type GuestWave } from "./guests.ts";
import { FIRST_ANTS, WAVES } from "./waves.ts";

// The numbers of "Midday Heat" ("Mittagshitze"): the second hazard level of chapter 6, in the cactus house (2026-12-21).
// Drops of water hang on the glass of the roof. Each drop is a small lens: it focuses the sun into a spot on the floor
// under it. The drop slides down the glass, and its spot wanders with it. A spot gets hot in steps. A burning spot sets
// the enemies that fly through it on fire, and it burns Seven if he stays in it. A stone makes a drop burst: its spot goes
// out. Meanwhile the enemies of the cactus house come in waves. See `sim/heat.ts`. All lengths are in field units, all
// times in seconds.

/**
 * The kinds of the enemies that come into the cactus house: the mealybugs with the ants that carry them, other ants,
 * and the hover flies.
 */
export const HEAT_GUESTS = [
  "ant",
  "fireant",
  "carpenter",
  "hoverfly",
  "mealybug",
  "herder",
] as const satisfies readonly EnemyKindName[];

/** A drop forms on the glass at the second `at`, at this x. Its height on the glass is `y` (without it, `HEAT.drop.y`). */
export type RoofDropStart = { at: number; x: number; y?: number };

/** `noon`: the second at which the sun stands highest. From then on, each spot gets hot faster. */
export type HeatGroup = {
  drops: readonly RoofDropStart[];
  guests: readonly GuestWave[];
  noon: number;
};

/** Drops at the same time, each `gap` later. */
const row = (at: number, gap: number, places: readonly number[]): RoofDropStart[] =>
  places.map((x, index) => ({ at: at + index * gap, x }));

/** A block with `columns` and `rows`, as the first block of ants of the game. */
const block = (columns: number, rows: number): AntGroup => ({
  ...FIRST_ANTS,
  columns,
  rows,
  spacingX: 130,
  swayDistance: 150,
});

export const HEAT = {
  /**
   * Four parts: the lesson with one drop at a time; two drops at a time; pairs among the fire ants; and the noon, when
   * three drops form at a time and the spots burn sooner.
   */
  drops: [
    ...row(1, 0, [0]),
    ...row(5.2, 0, [-380]),
    ...row(8, 0, [380]),
    ...row(11.5, 1.2, [-220, 300]),
    ...row(15.5, 2, [-520, 100]),
    ...row(19.5, 1, [560, -300]),
    ...row(23.5, 1, [0, 420]),
    ...row(27.5, 0.6, [-460, 160]),
    ...row(31, 0.4, [-120, 500]),
    ...row(34.2, 0.5, [-600, 260]),
    ...row(37.4, 0.4, [20, -360]),
    ...row(40.6, 0.5, [460, -160]),
    ...row(43.6, 0.4, [620, -520]),
    ...row(48, 0.4, [-300, 300, 0]),
    ...row(51.4, 0.5, [-560, 560, -140]),
    ...row(54.8, 0.4, [200, -420, 460]),
    ...row(58.2, 0.4, [-260, 120, 620]),
    ...row(61.6, 0.4, [-520, 20, 360]),
  ] satisfies RoofDropStart[],
  guests: [
    { at: 0.4, wave: { ants: block(8, 3) }, grains: 6 },
    { at: 14, wave: { hoverflies: block(8, 3) }, grains: 6 },
    { at: 29, wave: { fireants: block(10, 3) }, grains: 7 },
    { at: 46.5, wave: WAVES.mealybugs, grains: 6 },
    { at: 55, wave: { ants: block(8, 2) }, grains: 4 },
  ] satisfies GuestWave[],
  noon: 47,

  /** The spot lies this far under its drop: the sun stands high, a little to the front. */
  lift: 150,
  drop: {
    /** A new drop forms at this height on the glass (in the picture, at the top of the field). */
    y: 405,
    radius: 30,
    hitPoints: 100,
    /**
     * It sticks for `still` seconds, then it runs down by `way` in `run` seconds, and so on. Each run takes it a little
     * to a side, at most by `side`.
     */
    still: { least: 0.9, most: 2 },
    run: 0.55,
    way: { least: 90, most: 160 },
    side: 40,
  },
  /**
   * The steps of the heat of a spot: it forms (no light yet), it gets warm (a large pale light), then hot (smaller and
   * brighter, with a pulsing ring and smoke: the warning), and then it burns until its drop is gone. At noon, each step
   * takes `noonPart` of its time.
   */
  steps: { form: 0.8, warm: 2, hot: 1.5 },
  noonPart: 0.6,
  /** The radius of the light of a spot in each step. */
  spot: { warm: 86, hot: 70, burning: 56 },
  /** A burning spot sets each enemy in it on fire, each `burnEach` seconds: each pulse of the fire does this damage. */
  burnEach: 0.4,
  burnDamage: 24,
  /** A guest that dies this soon after the sun set it on fire is a kill of the sun: two times its pollen. */
  sunKill: 2.5,
  /** Seven burns after this time in a burning spot, in this part of its radius. Out of it, he cools two times as fast. */
  scorch: 0.32,
  scorchPart: 0.85,
  /** The grains: for each drop that bursts, and at the end. */
  pollen: { drop: 1, end: 6 },
  /** The last picture: a cloud covers the sun. */
  endSeconds: 2.8,
  /** The hints: at the start and at noon. */
  hintSeconds: 6,
  noonHint: 4,
};

/** All pollen of the level: each drop, two times the share of each guest (one that the sun kills), and the end. */
export const HEAT_POLLEN =
  HEAT.drops.length * HEAT.pollen.drop + mostGuestGrains(HEAT.guests) + HEAT.pollen.end;
